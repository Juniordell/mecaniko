"""Shared pytest fixtures for all tests."""

import asyncio
from unittest.mock import MagicMock

import pytest


@pytest.fixture(autouse=True)
def reset_sse_app_status():
    """Reset sse_starlette AppStatus event per test to avoid event-loop binding errors."""
    try:
        from sse_starlette.sse import AppStatus
        AppStatus.should_exit_event = asyncio.Event()
    except ImportError:
        pass


@pytest.fixture
def mock_agent():
    """Generic mock agent returning a high-confidence response."""
    agent = MagicMock()
    agent.invoke.return_value = {
        "messages": [MagicMock(content="Revenue is $127K")]
    }
    return agent


@pytest.fixture
def sample_trace():
    """An AgentTrace with a successful tool call."""
    from mecaniko.observability.tracer import AgentTrace
    trace = AgentTrace(question="What is revenue?")
    trace.tools_called = ["execute_sql"]
    trace.total_steps = 2
    trace.confidence = 0.95
    return trace
