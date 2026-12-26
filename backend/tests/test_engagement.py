"""Integration tests, isolated SQLite database."""
import os
import tempfile
import unittest
from datetime import datetime, timezone, timedelta

tmp = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = "sqlite:///" + tmp.name + "/test.db"

from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from models import Startup
from engagement import rank_time


class TestEngagement(unittest.TestCase):
    def test_roles_metrics_team_and_cooldowns(self):
        with TestClient(app) as client:
            def login(email, password):
                r = client.post("/api/auth/login", json={"email": email, "password": password})
                self.assertEqual(r.status_code, 200, r.text)
                return {"X-Session-Id": r.json()["session_id"]}

            admin = login("admin@mipt.ru", "admin123")
            investor = login("investor@mipt.ru", "investor123")
            owner = login("agroflying@startup.ru", "startup123")
            other = login("neuro@startup.ru", "startup123")
            startups = client.get("/api/startups", headers=owner).json()
            self.assertEqual(len(startups), 1)
            sid = startups[0]["id"]
            path = "/api/startups/" + sid
            self.assertEqual(client.get(path, headers=other).status_code, 403)
            self.assertEqual(client.get(path, headers=investor).status_code, 404)
            self.assertEqual(client.get(path + "/logs", headers=investor).status_code, 404)
            self.assertEqual(client.get(path + "/metrics", headers=investor).status_code, 403)
            self.assertEqual(client.put(path, headers=investor, json={"name":"bad"}).status_code, 403)
            self.assertEqual(client.post(path + "/approve", headers=admin).status_code, 200)
            # No metrics or owner login address in the investor's public response.
            detail = client.get(path, headers=investor).json()
            self.assertNotIn("unique_visits", detail)
            self.assertIsNone(detail["owner_email"])
            self.assertEqual(client.get(path, headers={"X-Session-Id": detail["owner_id"]}).status_code, 401)
            for _ in range(2):
                self.assertEqual(client.post(path + "/impression", headers=investor).status_code, 204)
                self.assertEqual(client.get(path, headers=investor).status_code, 200)
            metrics = client.get(path + "/metrics", headers=owner).json()
            self.assertEqual(metrics["unique_impressions"], 1)
            self.assertEqual(metrics["unique_visits"], 1)
            self.assertEqual(client.get(path + "/metrics", headers=admin).json(), metrics)
            member = dict(id="abc", name="Аня", role="CEO", contacts="", description="")
            original = detail["last_updated"]
            r = client.put(path, headers=owner, json={"contacts":"hello@example.org","team_members":[member]})
            self.assertEqual(r.status_code, 200, r.text)
            self.assertEqual(r.json()["last_updated"], original)
            self.assertEqual(len(client.get(path + "/logs", headers=owner).json()), 1)
            member["description"] = "New description"
            self.assertEqual(client.put(path, headers=owner, json={"team_members":[member]}).status_code, 200)
            self.assertEqual(len(client.get(path + "/logs", headers=owner).json()), 1)
            member["role"] = "CTO"
            self.assertEqual(client.put(path, headers=owner, json={"team_members":[member]}).status_code, 200)
            self.assertEqual(len(client.get(path + "/logs", headers=owner).json()), 2)
            self.assertEqual(client.put(path, headers=owner, json={"status":"closed"}).status_code, 403)
            event = {"event_type":"launch"}
            r = client.post(path + "/update-status", headers=owner, json=event)
            self.assertEqual(r.status_code, 200, r.text)
            self.assertEqual(client.post(path + "/update-status", headers=owner, json=event).status_code, 429)
            self.assertEqual(client.post(path + "/pet", headers=investor).status_code, 403)
            r = client.post(path + "/pet", headers=owner)
            self.assertEqual(r.status_code, 200, r.text)
            self.assertEqual(client.post(path + "/pet", headers=owner).status_code, 429)
            self.assertEqual(client.get(path, headers=owner).json()["last_updated"], client.get(path, headers=investor).json()["last_updated"])
            self.assertEqual(len(client.get(path + "/logs", headers=owner).json()), 3)

    def test_rank(self):
        now = datetime.now(timezone.utc)
        old = Startup(last_updated=now - timedelta(days=10), last_pet_at=now)
        fresh = Startup(last_updated=now)
        self.assertGreater(rank_time(old), old.last_updated)
        self.assertLess(rank_time(old), rank_time(fresh))


if __name__ == "__main__":
    unittest.main()
