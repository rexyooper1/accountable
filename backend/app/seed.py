"""The sample data: made-up companies and people, with dates counted back from today.

`python -m app.seed` deletes everything and starts again from this.
"""

import re
from datetime import date, datetime, time, timedelta
from random import Random
from typing import Any

from sqlalchemy import Connection, insert, inspect

from app import clock, db
from app.stages import OPEN_STAGES, STAGES, USUAL_PROBABILITY, label

# Name, industry, notes, then its people: name, job title, status.
ORGANIZATIONS = [
    ("Halvorsen Logistics", "Logistics", "Three warehouses. Deliveries to the main site only.", [
        ("Priya Nair", "Operations director", "customer"),
        ("Owen Halvorsen", "Managing director", "qualified"),
        ("Tess Marlowe", "Warehouse manager", "lead"),
    ]),
    ("Kestrel Manufacturing", "Manufacturing", "Budget year starts in April.", [
        ("Joel Haddad", "Head of IT", "customer"),
        ("Irene Castellan", "Plant manager", "qualified"),
        ("Dev Raman", "Quality lead", "lead"),
    ]),
    ("Meridian Vale Clinics", "Healthcare", "Six clinics. New suppliers need a data protection review.", [
        ("Sam Whitfield", "Practice manager", "qualified"),
        ("Dr Noor Aziz", "Clinical director", "lead"),
        ("Hannah Pell", "Finance manager", "customer"),
    ]),
    ("Lumen Home", "Retail", "Eleven shops and an online store.", [
        ("Maya Lindqvist", "Head of digital", "customer"),
        ("Felix Osei", "Store operations", "qualified"),
        ("Greta Holm", "Buyer", "lead"),
    ]),
    ("Northgate Mutual", "Financial services", "Security questionnaire on file.", [
        ("Ruth Adeyemi", "Chief information officer", "customer"),
        ("Colin Brask", "Procurement manager", "qualified"),
        ("Yuki Tanabe", "Branch manager", "lead"),
    ]),
    ("Bluefin Harbor Hotels", "Hospitality", "Quiet season is January to March.", [
        ("Carlos Mendez", "General manager", "customer"),
        ("Anouk Verhoeven", "Events manager", "lead"),
        ("Peter Lund", "Head of guest services", "qualified"),
    ]),
    ("Brightwater Dental", "Healthcare", "Prefers fixed-price work.", [
        ("Tom Okafor", "Owner", "customer"),
        ("Lucy Farrant", "Reception manager", "lead"),
        ("Imran Sheikh", "Dentist", "lead"),
    ]),
    ("Pepper & Pine Bakery", "Food and drink", "Call before noon. The ovens are off by then.", [
        ("Ana Sousa", "Founder", "customer"),
        ("Milo Grant", "Shop manager", "qualified"),
        ("Bea Lockhart", "Wholesale manager", "lead"),
    ]),
    ("Corvid Freight", "Logistics", "Runs its own fleet of 40 vans.", [
        ("Lena Brandt", "Fleet manager", "qualified"),
        ("Marcus Teal", "Finance director", "customer"),
        ("Joanna Reyes", "Dispatcher", "lead"),
    ]),
    ("Quillstone Books", "Media", "Two people sign off anything over $20,000.", [
        ("Edith Rowan", "Publisher", "customer"),
        ("Samir Patel", "Production editor", "lead"),
        ("Clara Voss", "Rights manager", "qualified"),
    ]),
    ("Fernhollow Farms", "Agriculture", "Best reached by phone.", [
        ("George Tilley", "Farm manager", "qualified"),
        ("Rosa Tilley", "Office manager", "lead"),
    ]),
    ("Redbarrow Construction", "Construction", "Pays on 60 days.", [
        ("Niall Corrigan", "Project director", "customer"),
        ("Freya Lindgren", "Site manager", "lead"),
    ]),
    ("Solvane Energy", "Energy", "Found us through the spring trade show.", [
        ("Amara Diallo", "Head of projects", "qualified"),
        ("Viktor Hale", "Field engineer", "lead"),
    ]),
    ("Oakhurst Legal", "Legal", "Needs everything in writing.", [
        ("Miriam Katz", "Practice director", "customer"),
        ("Julian Frost", "Associate", "lead"),
    ]),
    ("Tidewell Marine", "Manufacturing", None, [
        ("Stefan Kroll", "Boatyard manager", "lead"),
        ("Paula Nunes", "Office manager", "qualified"),
    ]),
]  # fmt: skip

# Name, main contact, stage, value, days until it's due, days since it began, own probability.
OPEN_DEALS = [
    ("Fleet tracking pilot", "Lena Brandt", "new", 36_000, 118, 9, 15),
    ("Clinic rollout, phase 1", "Sam Whitfield", "new", 92_000, 140, 14, None),
    ("Annual support renewal", "Tom Okafor", "new", 12_500, -4, 40, None),
    ("ERP integration", "Joel Haddad", "qualified", 125_000, 74, 48, None),
    ("Store refit", "Felix Osei", "qualified", 64_000, 45, 39, None),
    ("Data migration", "Ruth Adeyemi", "qualified", 38_500, -12, 66, 30),
    ("Patient portal", "Hannah Pell", "proposal", 148_000, -5, 82, None),
    ("Booking system", "Carlos Mendez", "proposal", 86_000, 34, 58, None),
    ("Route planning", "Priya Nair", "proposal", 41_000, 22, 51, 60),
    ("Network upgrade", "Colin Brask", "negotiation", 112_000, 13, 96, None),
    ("Loyalty app", "Maya Lindqvist", "negotiation", 67_500, 26, 77, None),
    ("Cold store sensors", "George Tilley", "negotiation", 29_800, -2, 70, 80),
]

# Name, main contact, value, days since it was won, days it took.
WON_DEALS = [
    ("Warehouse Wi-Fi", "Priya Nair", 46_000, 3, 62),
    ("Website rebuild", "Ana Sousa", 24_200, 20, 45),
    ("Security audit", "Ruth Adeyemi", 57_500, 48, 71),
    ("Card readers", "Carlos Mendez", 42_300, 79, 38),
    ("Contract archive", "Miriam Katz", 61_400, 110, 80),
    ("Payroll setup", "Marcus Teal", 38_800, 140, 55),
    ("Plant dashboards", "Joel Haddad", 54_000, 171, 92),
    ("Site cameras", "Niall Corrigan", 47_600, 201, 49),
    ("Appointment reminders", "Tom Okafor", 29_500, 232, 33),
    ("Editorial calendar", "Edith Rowan", 36_900, 262, 41),
    ("Stock count app", "Maya Lindqvist", 25_250, 293, 66),
    ("Van booking", "Marcus Teal", 31_400, 320, 44),
]

# As above, with the furthest stage it reached before it was lost.
LOST_DEALS = [
    ("Kiosk trial", "Peter Lund", 16_500, 19, 30, "qualified"),
    ("Training portal", "Colin Brask", 58_000, 57, 64, "negotiation"),
    ("Analytics retainer", "Sam Whitfield", 40_000, 99, 52, "proposal"),
    ("Boatyard planner", "Stefan Kroll", 27_300, 165, 22, "new"),
    ("Delivery portal", "Milo Grant", 21_800, 236, 47, "proposal"),
    ("Meter readings", "Amara Diallo", 33_600, 290, 35, "qualified"),
]

# Deal or contact, type, description, days since it was logged, days until it's due, done.
FOLLOW_UPS = [
    ("Data migration", "call", "Call Ruth about the data migration scope", 16, -8, False),
    ("Patient portal", "email", "Send the revised quote for the patient portal", 11, -5, False),
    ("Ana Sousa", "call", "Check how the new website is doing", 13, -3, False),
    ("Cold store sensors", "note", "Confirm how many sensors each cold store needs", 6, -1, False),
    ("Network upgrade", "call", "Go through the contract changes with Colin", 4, 1, False),
    ("ERP integration", "note", "Book a demo with the plant team", 5, 3, False),
    ("Carlos Mendez", "email", "Ask Carlos who else signs off the booking system", 7, 6, False),
    ("Loyalty app", "call", "Agree a start date for the loyalty app", 3, 9, False),
    ("Lena Brandt", "email", "Send Lena the two references she asked for", 2, 12, False),
    ("Store refit", "note", "Check the refit budget has been approved", 9, 30, False),
    ("Warehouse Wi-Fi", "call", "Arrange the installation visit", 20, -12, True),
    ("Miriam Katz", "email", "Send the archive handover notes", 100, -92, True),
    ("Route planning", "email", "Send the route planning proposal", 30, -24, True),
    ("Edith Rowan", "call", "Ask how the first month went", 230, -221, True),
]

ACTIVITIES = 80

DEAL_TEXTS = [
    ("call", "Talked through what {first} needs and when"),
    ("email", "Sent the first estimate"),
    ("note", "{first} wants one invoice at the end, not stage payments"),
    ("call", "{first} asked for two references"),
    ("email", "Shared the timeline and the list of open questions"),
    ("note", "They are comparing us with one other supplier"),
    ("call", "Went over the scope. Two items moved to a later phase"),
    ("email", "Sent answers to their security questions"),
    ("note", "Finance needs to see the numbers before {first} can agree"),
    ("call", "Quick check-in. No blockers"),
    ("email", "Confirmed the price in writing"),
    ("note", "Site visit went well. Access is through the side gate"),
    ("call", "{first} would like to start as soon as possible"),
    ("email", "Sent a shorter version of the proposal for the board"),
]

CONTACT_TEXTS = [
    ("call", "Introductory call. Good fit for later in the year"),
    ("note", "{first} prefers calls on Thursdays"),
    ("email", "Sent our company overview"),
    ("call", "Caught up on their plans for the next quarter"),
    ("note", "Met at the regional trade show"),
    ("email", "Shared a case study from the same industry"),
    ("call", "Left a voicemail"),
    ("note", "{first} is away for most of next month"),
    ("email", "Thanked {first} for the introduction to a colleague"),
    ("call", "Asked about support hours and response times"),
    ("note", "Happy to act as a reference"),
    ("email", "Replied with the price list {first} asked for"),
]


def reset() -> None:
    """Deletes everything and puts the sample data back."""
    with db.writing() as conn:
        db.metadata.drop_all(conn)
        _fill(conn)


def fill_if_new() -> None:
    """Creates and fills a new database. One that already has tables is left alone."""
    with db.writing() as conn:
        if not inspect(conn).has_table(db.organizations.name):
            _fill(conn)


def _fill(conn: Connection) -> None:
    db.metadata.create_all(conn)
    _SampleData(conn).add()


class _SampleData:
    def __init__(self, conn: Connection) -> None:
        self.conn = conn
        self.today = clock.today()
        self.random = Random(2026)  # Always the same, so that the data is too.
        self.contacts: dict[str, dict[str, Any]] = {}
        self.deals: dict[str, dict[str, Any]] = {}

    def add(self) -> None:
        self._add_organizations_and_contacts()
        for name, contact, stage, value, due, age, probability in OPEN_DEALS:
            stages = OPEN_STAGES[: OPEN_STAGES.index(stage) + 1]
            last_move = max(1, age // (len(stages) + 1))
            self._add_deal(
                name, contact, value, stages, age, last_move,
                probability=probability or USUAL_PROBABILITY[stage],
                close_date=self._day(-due),
            )  # fmt: skip
        for name, contact, value, closed, took in WON_DEALS:
            self._add_closed_deal(name, contact, value, closed, took, STAGES[:5])
        for name, contact, value, closed, took, furthest in LOST_DEALS:
            stages = (*OPEN_STAGES[: OPEN_STAGES.index(furthest) + 1], "lost")
            self._add_closed_deal(name, contact, value, closed, took, stages)
        self._add_activities()

    def _add_organizations_and_contacts(self) -> None:
        added = self._time(400)
        for name, industry, notes, people in ORGANIZATIONS:
            domain = re.sub(r"[^a-z]", "", name.lower()) + ".example"
            organization_id = self._insert(
                db.organizations, added,
                name=name, industry=industry, website=domain, notes=notes,
            )  # fmt: skip
            for person, job_title, status in people:
                mailbox = person.removeprefix("Dr ").lower().replace(" ", ".")
                contact = {
                    "name": person,
                    "job_title": job_title,
                    "status": status,
                    "email": f"{mailbox}@{domain}",
                    "phone": f"({self.random.randint(201, 989)}) 555-01{self.random.randint(0, 99):02}",
                    "organization_id": organization_id,
                }
                self.contacts[person] = contact | {"id": self._insert(db.contacts, added, **contact)}

    def _add_closed_deal(
        self, name: str, contact: str, value: int, closed: int, took: int, stages: tuple[str, ...]
    ) -> None:
        if closed == WON_DEALS[0][3]:
            # The latest win always falls in this month, so the dashboard's first figure isn't $0.
            closed = min(closed, self.today.day - 1)
        self._add_deal(
            name, contact, value, stages, closed + took, closed,
            probability=USUAL_PROBABILITY[stages[-1]],
            close_date=self._day(closed),
            expected_close_date_before_close=self._day(closed - self.random.randint(-6, 20)),
        )  # fmt: skip

    def _add_deal(
        self, name: str, contact: str, value: int, stages: tuple[str, ...],
        began: int, last_move: int, **fields: Any,
    ) -> None:  # fmt: skip
        """Adds a deal that went through `stages`, the last of them `last_move` days ago."""
        stage = stages[-1]
        position = sum(deal["stage"] == stage for deal in self.deals.values())
        person = self.contacts[contact]
        deal_id = self._insert(
            db.deals, self._time(began, 9),
            name=name, stage=stage, value=value, position=position,
            contact_id=person["id"], organization_id=person["organization_id"], **fields,
        )  # fmt: skip
        self.deals[name] = {
            "id": deal_id, "stage": stage, "contact": contact, "began": began,
            "ended": last_move if stage in ("won", "lost") else 1,
        }  # fmt: skip

        moves = len(stages) - 1
        for step, (before, after) in enumerate(zip(stages, stages[1:]), start=1):
            days_ago = began - (began - last_move) * step // moves
            # A move made today is dated early, so that it's never in the future.
            hour = self.random.randint(10, 16) if days_ago else 0
            self._insert(
                db.activities, self._time(days_ago, hour, self.random.randint(0, 59)),
                type="stage_change", deal_id=deal_id,
                description=f"Moved from {label(before)} to {label(after)}",
            )  # fmt: skip

    def _add_activities(self) -> None:
        for about, type_, text, logged, due, done in FOLLOW_UPS:
            self._log(about, type_, text, logged, follow_up_date=self._day(-due), done=done)

        remaining = ACTIVITIES - len(FOLLOW_UPS)
        deals = list(self.deals)
        people = self.random.sample(list(self.contacts), len(self.contacts))
        for number in range(remaining):
            # Two in three are about a deal, while it was going on.
            if number % 3 < 2:
                about = deals[number % len(deals)]
                deal = self.deals[about]
                type_, text = DEAL_TEXTS[number % len(DEAL_TEXTS)]
                logged = self.random.randint(max(deal["ended"], 1), max(deal["began"] - 1, 1))
                first = _first_name(deal["contact"])
            else:
                about = people[number // 3]
                type_, text = CONTACT_TEXTS[number // 3 % len(CONTACT_TEXTS)]
                logged = self.random.randint(1, 210)
                first = _first_name(about)
            self._log(about, type_, text.format(first=first), logged)

    def _log(self, about: str, type_: str, text: str, logged: int, **fields: Any) -> None:
        if about in self.deals:
            fields["deal_id"] = self.deals[about]["id"]
        else:
            fields["contact_id"] = self.contacts[about]["id"]
        at = self._time(logged, self.random.randint(9, 17), self.random.randrange(0, 60, 5))
        self._insert(db.activities, at, type=type_, description=text, **fields)

    def _insert(self, table, at: datetime, **values: Any) -> int:
        if table is db.activities:
            values["occurred_at"] = at
        values |= {"created_at": at, "updated_at": at}
        return self.conn.execute(insert(table).values(**values)).inserted_primary_key[0]

    def _day(self, days_ago: int) -> date:
        return self.today - timedelta(days=days_ago)

    def _time(self, days_ago: int, hour: int = 9, minute: int = 0) -> datetime:
        return datetime.combine(self._day(days_ago), time(hour, minute))


def _first_name(person: str) -> str:
    return person.removeprefix("Dr ").split()[0]


if __name__ == "__main__":
    reset()
    print("Done. Accountable has its sample data back.")
