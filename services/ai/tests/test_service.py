import os
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from app.main import app


class ServiceTest(unittest.TestCase):
    def setUp(self):
        token = "internal-test-token-with-32-characters"
        env = patch.dict(os.environ, {"AI_INTERNAL_SERVICE_TOKEN": token, "AI_CHAT_MODEL": "study"})
        env.start()
        self.addCleanup(env.stop)
        self.client = TestClient(app)
        self.headers = {"Authorization": "Bearer " + token}

    def test_private_endpoints(self):
        self.assertEqual(self.client.get("/health").status_code, 401)
        self.assertEqual(self.client.post("/assist", json={"question": "Hi"}).status_code, 401)

    def test_client_cannot_choose_model_or_identity(self):
        result = self.client.post("/assist", headers=self.headers,
                                  json={"question": "Hello", "collegeId": "another"})
        self.assertEqual(result.status_code, 422)

    @patch("app.main.provider", new_callable=AsyncMock)
    def test_health_requires_configured_model(self, provider):
        provider.return_value = {"data": []}
        self.assertEqual(self.client.get("/health", headers=self.headers).status_code, 503)
        provider.return_value = {"data": [{"id": "study"}]}
        self.assertEqual(self.client.get("/health", headers=self.headers).json(), {"ready": True})

    @patch("app.main.provider", new_callable=AsyncMock)
    def test_validates_completion(self, provider):
        provider.return_value = {"choices": []}
        result = self.client.post("/assist", headers=self.headers, json={"question": "Explain sets"})
        self.assertEqual(result.status_code, 502)
        provider.return_value = {"choices": [{"message": {"content": "A collection."}}]}
        result = self.client.post("/assist", headers=self.headers, json={"question": "Explain sets"})
        self.assertEqual(result.json(), {"answer": "A collection."})
