from datetime import datetime

import pytest

ACTIVITY = {"type": "call", "description": "Asked about pricing", "occurred_at": "2026-12-17T09:00:00"}


def timeline(client, kind: str, id_: int) -> list[str]:
    return [entry["description"] for entry in client.get(f"/api/{kind}/{id_}/timeline").json()]


def test_an_activity_can_be_logged_changed_and_deleted(client, saved):
    contact = saved.contact("Ana")
    added = client.post(
        "/api/activities", json=ACTIVITY | {"contact_id": contact, "follow_up_date": "2026-12-20"}
    )
    assert added.status_code == 201
    entry = added.json()
    assert entry == ACTIVITY | {
        "id": entry["id"],
        "follow_up_date": "2026-12-20",
        "done": False,
        "contact_id": contact,
        "contact_name": "Ana",
        "deal_id": None,
        "deal_name": None,
    }
    url = f"/api/activities/{entry['id']}"

    changed = client.put(url, json=ACTIVITY | {"description": "Sent pricing"}).json()
    assert (changed["description"], changed["follow_up_date"]) == ("Sent pricing", None)
    assert changed["contact_id"] == contact

    assert client.delete(url).status_code == 204
    assert timeline(client, "contacts", contact) == []


def test_an_activity_needs_exactly_one_contact_or_deal(client, saved):
    contact, deal = saved.contact(), saved.deal()
    for links in ({}, {"contact_id": contact, "deal_id": deal}):
        response = client.post("/api/activities", json=ACTIVITY | links)
        assert response.status_code == 400
        assert response.json()["detail"] == "Choose one contact or one deal"


def test_an_activity_needs_a_contact_or_deal_that_exists(client):
    assert client.post("/api/activities", json=ACTIVITY | {"contact_id": 9}).status_code == 404
    assert client.post("/api/activities", json=ACTIVITY | {"deal_id": 9}).status_code == 404


def test_a_follow_up_can_be_ticked_done_and_undone(client, saved):
    activity = saved.activity(contact_id=saved.contact(), follow_up_date=datetime(2026, 12, 20))
    url = f"/api/activities/{activity}/done"
    assert client.patch(url, json={"done": True}).json()["done"] is True
    assert client.patch(url, json={"done": False}).json()["done"] is False


def test_an_activity_without_a_follow_up_cannot_be_ticked(client, saved):
    activity = saved.activity(contact_id=saved.contact())
    assert client.patch(f"/api/activities/{activity}/done", json={"done": True}).status_code == 400


def test_removing_a_done_follow_up_clears_its_tick(client, saved):
    activity = saved.activity(contact_id=saved.contact(), follow_up_date=datetime(2026, 12, 20), done=True)
    assert client.put(f"/api/activities/{activity}", json=ACTIVITY).json()["done"] is False


@pytest.mark.parametrize("new_date, done", [("2026-12-20", True), ("2026-12-28", False)])
def test_a_done_follow_up_is_to_do_again_only_when_its_date_changes(client, saved, new_date, done):
    activity = saved.activity(contact_id=saved.contact(), follow_up_date=datetime(2026, 12, 20), done=True)
    edited = client.put(f"/api/activities/{activity}", json=ACTIVITY | {"follow_up_date": new_date})
    assert edited.json()["done"] is done
    waiting = [entry["id"] for entry in client.get("/api/dashboard").json()["follow_ups"]]
    assert waiting == ([] if done else [activity])


def test_missing_activities_are_a_404(client):
    assert client.put("/api/activities/9", json=ACTIVITY).status_code == 404
    assert client.patch("/api/activities/9/done", json={"done": True}).status_code == 404
    assert client.delete("/api/activities/9").status_code == 404


def test_stage_changes_cannot_be_created_edited_ticked_or_deleted_by_hand(client, saved):
    deal = saved.deal()
    client.post(f"/api/deals/{deal}/move", json={"stage": "proposal", "index": 0})
    [entry] = client.get(f"/api/deals/{deal}/timeline").json()
    url = f"/api/activities/{entry['id']}"

    by_hand = client.post("/api/activities", json=ACTIVITY | {"type": "stage_change", "deal_id": deal})
    assert by_hand.status_code == 422
    for response in (
        client.put(url, json=ACTIVITY),
        client.patch(f"{url}/done", json={"done": True}),
        client.delete(url),
    ):
        assert response.status_code == 400
        assert response.json()["detail"] == "Stage changes can't be edited or deleted"
    assert client.get(f"/api/deals/{deal}/timeline").json() == [entry]


def test_a_timeline_is_newest_first_by_when_it_happened(client, saved):
    deal = saved.deal()
    for day, text in ((3, "third"), (1, "first"), (2, "second")):
        saved.activity(deal_id=deal, description=text, occurred_at=datetime(2026, 12, day))
    saved.activity(deal_id=saved.deal("Other"), description="elsewhere")
    assert timeline(client, "deals", deal) == ["third", "second", "first"]


def test_a_contacts_timeline_includes_the_deals_they_lead(client, saved):
    contact = saved.contact()
    deal = saved.deal("Website", contact_id=contact)
    saved.activity(contact_id=contact, description="own", occurred_at=datetime(2026, 12, 1))
    saved.activity(deal_id=deal, description="on the deal", occurred_at=datetime(2026, 12, 2))
    saved.activity(contact_id=saved.contact("Joel"), description="someone else's")

    entries = client.get(f"/api/contacts/{contact}/timeline").json()

    assert [(entry["description"], entry["deal_name"]) for entry in entries] == [
        ("on the deal", "Website"),
        ("own", None),
    ]


def test_a_deals_activities_follow_its_current_main_contact(client, saved):
    before, after, org = saved.contact("Ana"), saved.contact("Joel"), saved.organization()
    deal = saved.deal("Website", contact_id=before, organization_id=org)
    saved.activity(contact_id=before, description="own")
    saved.activity(deal_id=deal, description="on the deal")

    body = {"name": "Website", "stage": "new", "value": 1, "organization_id": org, "contact_id": after}
    client.put(f"/api/deals/{deal}", json=body)

    assert timeline(client, "contacts", before) == ["own"]
    assert timeline(client, "contacts", after) == ["on the deal"]


def test_an_organizations_timeline_joins_those_of_its_contacts_and_deals(client, saved):
    org, other = saved.organization(), saved.organization("Fabrikam")
    ana = saved.contact("Ana", organization_id=org)
    joel = saved.contact("Joel", organization_id=other)
    # People can lead another organization's deals, which stay in that organization's timeline.
    website = saved.deal("Website", organization_id=org, contact_id=ana)
    led_by_joel = saved.deal("Audit", organization_id=org, contact_id=joel)
    fabrikams = saved.deal("Fabrikam deal", organization_id=other, contact_id=ana)
    saved.activity(contact_id=ana, description="with Ana", occurred_at=datetime(2026, 12, 2))
    saved.activity(deal_id=website, description="on Website", occurred_at=datetime(2026, 12, 3))
    saved.activity(deal_id=led_by_joel, description="on Audit", occurred_at=datetime(2026, 12, 1))
    saved.activity(contact_id=joel, description="with Joel")
    saved.activity(deal_id=fabrikams, description="on Fabrikam's deal")
    saved.activity(contact_id=saved.contact("Freelancer"), description="with no organization")

    entries = client.get(f"/api/organizations/{org}/timeline").json()

    assert [(entry["description"], entry["contact_name"], entry["deal_name"]) for entry in entries] == [
        ("on Website", None, "Website"),
        ("with Ana", "Ana", None),
        ("on Audit", None, "Audit"),
    ]


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_the_timeline_of_a_missing_record_is_a_404(client, kind):
    assert client.get(f"/api/{kind}/9/timeline").status_code == 404
