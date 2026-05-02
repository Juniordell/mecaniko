"""Failing tests for src.mecaniko.whatsapp — Module 5 WhatsApp Automation.

RED by design. The following do not exist yet:
- `TwilioWhatsAppClient`
- `LoggingWhatsAppClient` (rename of `WhatsAppClient`)
- `make_whatsapp_client(settings)`

All HTTP calls are mocked — no real Twilio requests are made.
"""

import logging
from unittest.mock import MagicMock, patch

import pytest

# These imports will fail until the implementer creates the symbols.
from mecaniko.whatsapp import (  # noqa: F401
    LoggingWhatsAppClient,
    TwilioWhatsAppClient,
    make_whatsapp_client,
)

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def twilio_client():
    return TwilioWhatsAppClient(
        account_sid="ACtest123",
        auth_token="secret",
        from_number="whatsapp:+14155238886",
    )


def _make_settings(*, account_sid=None):
    s = MagicMock()
    s.twilio_account_sid = account_sid
    s.twilio_auth_token = "secret" if account_sid else None
    s.twilio_whatsapp_from = "whatsapp:+14155238886"
    return s


def _mock_http_response(status_code=201, json_body=None):
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = json_body or {"sid": "SM123"}
    resp.raise_for_status = MagicMock()
    if status_code >= 400:
        resp.raise_for_status.side_effect = Exception(f"HTTP {status_code}")
    return resp


# ---------------------------------------------------------------------------
# TestTwilioWhatsAppClient
# ---------------------------------------------------------------------------


class TestTwilioWhatsAppClient:
    """Tests for TwilioWhatsAppClient.send_template()."""

    def test_send_template_posts_to_twilio_url(self, twilio_client):
        """send_template must POST to the correct Twilio Messages API URL."""
        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.return_value = _mock_http_response(201)

            twilio_client.send_template(
                to="+5511999999999",
                template="aprovacao_link",
                variables={"1": "Gol 2018", "2": "R$ 350,00"},
            )

            mock_http.post.assert_called_once()
            call_url = mock_http.post.call_args.args[0]
            assert "ACtest123" in call_url
            assert "Messages" in call_url or "messages" in call_url

    def test_send_template_uses_basic_auth(self, twilio_client):
        """send_template must authenticate with account_sid and auth_token via basic auth."""
        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.return_value = _mock_http_response(201)

            twilio_client.send_template(
                to="+5511999999999",
                template="chegada",
                variables={"1": "Oficina X", "2": "Gol 2018"},
            )

            # auth must be passed — either as kwarg 'auth' or inside the client constructor
            call_kwargs = mock_http.post.call_args.kwargs
            call_args = mock_http.post.call_args.args
            all_values = str(call_kwargs) + str(call_args)
            assert "ACtest123" in all_values and "secret" in all_values

    def test_send_template_prefixes_to_with_whatsapp(self, twilio_client):
        """send_template must prefix the recipient number with 'whatsapp:'."""
        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.return_value = _mock_http_response(201)

            twilio_client.send_template(
                to="+5511999999999",
                template="chegada",
                variables={"1": "Oficina X", "2": "Gol 2018"},
            )

            call_kwargs = mock_http.post.call_args.kwargs
            call_args = mock_http.post.call_args.args
            all_values = str(call_kwargs) + str(call_args)
            assert "whatsapp:+5511999999999" in all_values

    def test_send_template_includes_from_number(self, twilio_client):
        """send_template must include the configured from_number in the POST body."""
        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.return_value = _mock_http_response(201)

            twilio_client.send_template(
                to="+5511999999999",
                template="chegada",
                variables={"1": "Oficina X", "2": "Gol 2018"},
            )

            call_kwargs = mock_http.post.call_args.kwargs
            call_args = mock_http.post.call_args.args
            all_values = str(call_kwargs) + str(call_args)
            assert "whatsapp:+14155238886" in all_values

    def test_send_template_retries_and_succeeds_on_second_attempt(self, twilio_client, caplog):
        """When first attempt fails but second succeeds, no ERROR is logged."""
        ok_resp = _mock_http_response(201)

        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.side_effect = [Exception("timeout"), ok_resp]

            with caplog.at_level(logging.ERROR, logger="mecaniko.whatsapp"):
                twilio_client.send_template(
                    to="+5511999999999",
                    template="chegada",
                    variables={"1": "Oficina X"},
                )

            assert mock_http.post.call_count == 2
            # No ERROR logged when eventually successful
            error_records = [r for r in caplog.records if r.levelno >= logging.ERROR]
            assert len(error_records) == 0

    def test_send_template_retries_three_times_then_logs_error(self, twilio_client, caplog):
        """When all 3 attempts fail, exactly 3 POSTs are made and ERROR is logged."""
        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.side_effect = Exception("connection refused")

            with caplog.at_level(logging.ERROR, logger="mecaniko.whatsapp"):
                # Should NOT raise — must swallow the error and log it
                twilio_client.send_template(
                    to="+5511999999999",
                    template="chegada",
                    variables={"1": "Oficina X"},
                )

            assert mock_http.post.call_count == 3
            error_records = [r for r in caplog.records if r.levelno >= logging.ERROR]
            assert len(error_records) >= 1

    def test_send_template_error_log_contains_template_name(self, twilio_client, caplog):
        """The final ERROR log must contain the template name so it's traceable."""
        with patch("httpx.Client") as mock_client_cls:
            mock_http = MagicMock()
            mock_client_cls.return_value.__enter__ = MagicMock(return_value=mock_http)
            mock_client_cls.return_value.__exit__ = MagicMock(return_value=False)
            mock_http.post.side_effect = Exception("500 Internal Server Error")

            with caplog.at_level(logging.ERROR, logger="mecaniko.whatsapp"):
                twilio_client.send_template(
                    to="+5511999999999",
                    template="aprovacao_link",
                    variables={},
                )

            error_messages = " ".join(
                r.getMessage() for r in caplog.records if r.levelno >= logging.ERROR
            )
            assert "aprovacao_link" in error_messages


# ---------------------------------------------------------------------------
# TestMakeWhatsAppClient
# ---------------------------------------------------------------------------


class TestMakeWhatsAppClient:
    """Tests for make_whatsapp_client(settings) factory function."""

    def test_returns_logging_client_when_no_account_sid(self):
        """When twilio_account_sid is None, factory must return LoggingWhatsAppClient."""
        settings = _make_settings(account_sid=None)
        client = make_whatsapp_client(settings)
        assert isinstance(client, LoggingWhatsAppClient)

    def test_returns_twilio_client_when_account_sid_set(self):
        """When twilio_account_sid is set, factory must return TwilioWhatsAppClient."""
        settings = _make_settings(account_sid="ACtest123")
        client = make_whatsapp_client(settings)
        assert isinstance(client, TwilioWhatsAppClient)
