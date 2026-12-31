import pytest


def test_organizations_are_listed_with_their_linked_counts(client, saved):
    org = saved.organization("Kestrel", industry="Manufacturing")
    saved.organization("Alder")
    saved.contact(organization_id=org)
    saved.contact(organization_id=org)
    saved.deal(organization_id=org, value=100.25)
    saved.deal(organization_id=org, value=50.50, stage="negotiation")
    saved.deal(organization_id=org, value=999, stage="won")
    saved.deal(organization_id=org, value=999, stage="lost")

    alder, kestrel = client.get("/api/organizations").json()

    assert kestrel["industry"] == "Manufacturing"
    assert (kestrel["contact_count"], kestrel["open_deal_count"], kestrel["open_value"]) == (2, 2, 150.75)
    assert (alder["contact_count"], alder["open_deal_count"], alder["open_value"]) == (0, 0, 0)


def test_an_organization_can_be_added_changed_and_deleted(client):
    added = client.post("/api/organizations", json={"name": "Kestrel", "website": "kestrel.example"})
    assert added.status_code == 201
    url = f"/api/organizations/{added.json()['id']}"

    assert client.put(url, json={"name": "Kestrel Ltd"}).json()["name"] == "Kestrel Ltd"
    assert client.get(url).json()["website"] is None

    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


def test_an_organizations_page_has_its_contacts_and_deals(client, saved):
    org = saved.organization()
    saved.contact("Ana", organization_id=org)
    saved.contact("Someone else")
    saved.deal("Website", organization_id=org)
    saved.deal("Another")

    page = client.get(f"/api/organizations/{org}").json()

    assert [contact["name"] for contact in page["contacts"]] == ["Ana"]
    assert [deal["name"] for deal in page["deals"]] == ["Website"]


def test_contacts_are_listed_with_their_organization(client, saved):
    org = saved.organization("Kestrel")
    saved.contact("Zoe", organization_id=org, status="customer")
    saved.contact("Ana")

    ana, zoe = client.get("/api/contacts").json()

    assert (ana["name"], ana["organization_name"], ana["status"]) == ("Ana", None, "lead")
    assert (zoe["name"], zoe["organization_name"], zoe["organization_id"]) == ("Zoe", "Kestrel", org)


def test_contacts_can_be_filtered_by_status(client, saved):
    saved.contact("Zoe", status="customer")
    saved.contact("Ana")
    names = [contact["name"] for contact in client.get("/api/contacts?status=customer").json()]
    assert names == ["Zoe"]


def test_a_contact_can_be_added_changed_and_deleted(client, saved):
    org = saved.organization("Kestrel")
    added = client.post("/api/contacts", json={"name": "Ana", "organization_id": org})
    assert added.status_code == 201
    assert added.json()["organization_name"] == "Kestrel"
    url = f"/api/contacts/{added.json()['id']}"

    changed = client.put(url, json={"name": "Ana Sousa", "status": "qualified"}).json()
    assert (changed["name"], changed["status"], changed["organization_id"]) == ("Ana Sousa", "qualified", None)

    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


def test_a_contacts_page_has_their_deals(client, saved):
    contact = saved.contact()
    saved.deal("Website", contact_id=contact)
    saved.deal("Another")
    page = client.get(f"/api/contacts/{contact}").json()
    assert [deal["name"] for deal in page["deals"]] == ["Website"]


def test_a_deal_comes_with_everything_the_screens_show(client, saved):
    org, contact = saved.organization("Kestrel"), saved.contact("Ana")
    deal = saved.deal("Website", organization_id=org, contact_id=contact, value=10.10, probability=25)

    [row] = client.get("/api/deals").json()

    assert row == client.get(f"/api/deals/{deal}").json()
    assert row == {
        "id": deal,
        "name": "Website",
        "stage": "new",
        "value": 10.1,
        "probability": 25,
        "expected_revenue": 2.53,
        "close_date": None,
        "reopened_close_date": None,
        "late": False,
        "position": 0,
        "organization_id": org,
        "organization_name": "Kestrel",
        "contact_id": contact,
        "contact_name": "Ana",
    }


@pytest.mark.parametrize(
    ("stage", "close_date", "late"),
    [
        ("new", "2026-12-16", True),
        ("negotiation", "2026-12-16", True),
        ("new", "2026-12-17", False),
        ("new", "2026-12-18", False),
        ("new", None, False),
        ("won", "2026-12-16", False),
        ("lost", "2026-12-16", False),
    ],
)
def test_an_open_deal_past_its_close_date_is_late(client, saved, stage, close_date, late):
    deal = saved.deal(stage=stage, close_date=close_date)
    assert client.get(f"/api/deals/{deal}").json()["late"] is late


def test_a_deal_can_be_added_changed_moved_and_deleted(client, saved):
    org = saved.organization()
    fields = {"name": "Website", "stage": "new", "value": 100, "organization_id": org}
    added = client.post("/api/deals", json=fields)
    assert added.status_code == 201
    assert added.json()["probability"] == 10
    url = f"/api/deals/{added.json()['id']}"

    assert client.put(url, json=fields | {"value": 250.5}).json()["value"] == 250.5

    moved = client.post(f"{url}/move", json={"stage": "won", "index": 0}).json()
    assert (moved["stage"], moved["probability"], moved["close_date"]) == ("won", 100, "2026-12-17")

    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


def test_deals_are_listed_in_board_order(client, saved):
    saved.deal("Low")
    saved.deal("High")
    saved.deal("Closed", stage="lost")
    assert [deal["name"] for deal in client.get("/api/deals").json()] == ["High", "Low", "Closed"]


def test_delete_impact_counts_what_is_linked(client, saved):
    org = saved.organization()
    contact = saved.contact(organization_id=org)
    deal = saved.deal(organization_id=org, contact_id=contact)
    saved.deal(organization_id=org)
    saved.activity(contact_id=contact)
    for _ in range(3):
        saved.activity(deal_id=deal)

    def impact(kind: str, id_: int):
        return client.get(f"/api/{kind}/{id_}/delete-impact").json()

    assert impact("organizations", org) == {"contacts": 1, "deals": 2, "activities": 0}
    assert impact("contacts", contact) == {"contacts": 0, "deals": 1, "activities": 1}
    assert impact("deals", deal) == {"contacts": 0, "deals": 0, "activities": 3}


def test_problems_come_back_as_a_message_per_field(client):
    response = client.post("/api/contacts", json={"name": "", "email": "ana"})
    assert response.status_code == 422
    assert response.json()["fields"] == {
        "name": "Enter a name",
        "email": "Enter an email address like name@example.com",
    }


def test_a_link_to_a_missing_record_is_reported_on_its_field(client):
    deal = {"name": "Website", "stage": "new", "value": 1, "organization_id": 9, "contact_id": 9}
    assert client.post("/api/deals", json=deal).json()["fields"] == {
        "organization_id": "This organization no longer exists",
        "contact_id": "This contact no longer exists",
    }
    contact = client.post("/api/contacts", json={"name": "Ana", "organization_id": 9})
    assert contact.status_code == 422
    assert contact.json()["fields"] == {"organization_id": "This organization no longer exists"}


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_a_missing_record_is_a_404(client, saved, kind):
    org = saved.organization()
    body = {"name": "A", "stage": "new", "value": 1, "organization_id": org}
    url = f"/api/{kind}/99"
    responses = [client.get(url), client.put(url, json=body), client.delete(url), client.get(f"{url}/delete-impact")]
    assert [response.status_code for response in responses] == [404] * 4
    assert responses[0].json()["detail"] == f"This {kind[:-1]} no longer exists"


def test_changes_are_still_there_after_a_restart(client, saved):
    from fastapi.testclient import TestClient

    from app.main import create_app

    client.post("/api/organizations", json={"name": "Kestrel"})
    with TestClient(create_app(), base_url="http://localhost") as restarted:
        assert [org["name"] for org in restarted.get("/api/organizations").json()] == ["Kestrel"]
