import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app import db


def count(conn, table) -> int:
    return conn.execute(select(func.count()).select_from(table)).scalar_one()


def test_an_activity_needs_exactly_one_of_contact_and_deal(conn, make):
    contact, deal = make.contact(), make.deal()

    with pytest.raises(IntegrityError):
        make.activity()
    with pytest.raises(IntegrityError):
        make.activity(contact_id=contact, deal_id=deal)

    make.activity(contact_id=contact)
    make.activity(deal_id=deal)


def test_deleting_an_organization_keeps_its_contacts_and_deals(conn, make, fetch):
    org = make.organization()
    contact, deal = make.contact(organization_id=org), make.deal(organization_id=org)

    conn.execute(db.organizations.delete().where(db.organizations.c.id == org))

    assert fetch(db.contacts, contact)["organization_id"] is None
    assert fetch(db.deals, deal)["organization_id"] is None


def test_deleting_a_contact_deletes_only_their_own_activities_and_keeps_their_deals(conn, make, fetch):
    contact = make.contact()
    deal = make.deal(contact_id=contact)
    own, on_deal = make.activity(contact_id=contact), make.activity(deal_id=deal)

    conn.execute(db.contacts.delete().where(db.contacts.c.id == contact))

    assert fetch(db.activities, own) is None
    assert fetch(db.activities, on_deal) is not None
    assert fetch(db.deals, deal)["contact_id"] is None


def test_deleting_a_deal_deletes_only_its_own_activities(conn, make, fetch):
    contact = make.contact()
    deal, other = make.deal(contact_id=contact), make.deal("Other")
    make.activity(deal_id=deal)
    kept = [make.activity(contact_id=contact), make.activity(deal_id=other)]

    conn.execute(db.deals.delete().where(db.deals.c.id == deal))

    assert count(conn, db.activities) == 2
    assert all(fetch(db.activities, id_) for id_ in kept)
    assert fetch(db.contacts, contact) is not None


def test_money_keeps_its_cents(make, fetch):
    assert str(fetch(db.deals, make.deal(value=1234.56))["value"]) == "1234.56"
