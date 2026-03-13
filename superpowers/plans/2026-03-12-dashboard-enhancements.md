# Dashboard Enhancement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance Pipedrive Analytics Dashboard with customizable widgets, advanced MCP-powered error logging, and multi-layer caching strategies for improved performance and user experience.

**Architecture:** Extend existing FastAPI backend with widget configuration API, implement structured logging with MCP integration, and deploy Redis-based multi-layer caching with intelligent invalidation.

**Tech Stack:** FastAPI, React, Redis, MCP (Model Context Protocol), SQLite, TypeScript, Python 3.12

---

## File Structure Analysis

**Backend Enhancements:**
- Create: `pipedrive-server/widgets/widget_manager.py` - Widget configuration system
- Create: `pipedrive-server/widgets/widget_models.py` - Widget data models
- Create: `pipedrive-server/logging/mcp_logger.py` - Enhanced MCP logging
- Create: `pipedrive-server/caching/redis_cache.py` - Redis cache implementation
- Create: `pipedrive-server/caching/cache_manager.py` - Multi-layer cache orchestration
- Modify: `pipedrive-server/main.py` - Add new endpoints and middleware
- Modify: `pipedrive-server/config.py` - Cache and logging configuration

**Frontend Enhancements:**
- Create: `anibal-dashboard/src/components/WidgetCustomizer.tsx` - Widget configuration UI
- Create: `anibal-dashboard/src/components/CustomizableGrid.tsx` - Drag-and-drop layout
- Create: `anibal-dashboard/src/services/widgetApi.ts` - Widget API client
- Create: `anibal-dashboard/src/hooks/useCustomization.ts` - Customization state management
- Modify: `anibal-dashboard/src/App.tsx` - Integrate customizable dashboard

**Infrastructure:**
- Create: `docker-compose.redis.yml` - Redis deployment
- Create: `scripts/setup_redis_cache.sh` - Redis setup automation
- Modify: `requirements.txt` - Add Redis dependencies

---

## Chunk 1: Advanced Caching Infrastructure

### Task 1: Redis Cache Implementation

**Files:**
- Create: `pipedrive-server/caching/redis_cache.py`
- Create: `pipedrive-server/caching/cache_manager.py`
- Modify: `pipedrive-server/config.py`
- Create: `docker-compose.redis.yml`

- [ ] **Step 1: Write Redis cache class test**

```python
# tests/test_redis_cache.py
import pytest
from unittest.mock import Mock, patch
from caching.redis_cache import RedisCache

def test_redis_cache_get_set():
    cache = RedisCache(host="localhost", port=6379, db=0)
    cache.set("test_key", {"data": "test"}, ttl=300)
    result = cache.get("test_key")
    assert result == {"data": "test"}

def test_redis_cache_invalidation():
    cache = RedisCache(host="localhost", port=6379, db=0)
    cache.set("test_key", {"data": "test"}, ttl=300)
    cache.invalidate("test_key")
    result = cache.get("test_key")
    assert result is None
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_redis_cache.py -v`
Expected: FAIL with "No module named 'caching.redis_cache'"

- [ ] **Step 3: Implement Redis cache class**

```python
# pipedrive-server/caching/redis_cache.py
import json
import redis
from typing import Any, Optional, Dict, List
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)

class RedisCache:
    def __init__(self, host: str = "localhost", port: int = 6379, db: int = 0,
                 decode_responses: bool = True):
        """Initialize Redis cache connection."""
        try:
            self.redis_client = redis.Redis(
                host=host,
                port=port,
                db=db,
                decode_responses=decode_responses,
                socket_connect_timeout=5,
                socket_timeout=5
            )
            # Test connection
            self.redis_client.ping()
            logger.info(f"Redis cache connected to {host}:{port}")
        except redis.ConnectionError as e:
            logger.error(f"Failed to connect to Redis: {e}")
            self.redis_client = None

    def get(self, key: str) -> Optional[Any]:
        """Get value from cache."""
        if not self.redis_client:
            return None

        try:
            value = self.redis_client.get(key)
            if value:
                return json.loads(value)
            return None
        except (redis.RedisError, json.JSONDecodeError) as e:
            logger.error(f"Error getting cache key {key}: {e}")
            return None

    def set(self, key: str, value: Any, ttl: int = 3600) -> bool:
        """Set value in cache with TTL."""
        if not self.redis_client:
            return False

        try:
            serialized_value = json.dumps(value, default=str)
            return self.redis_client.setex(key, ttl, serialized_value)
        except (redis.RedisError, json.JSONEncodeError) as e:
            logger.error(f"Error setting cache key {key}: {e}")
            return False

    def invalidate(self, key: str) -> bool:
        """Remove key from cache."""
        if not self.redis_client:
            return False

        try:
            return bool(self.redis_client.delete(key))
        except redis.RedisError as e:
            logger.error(f"Error invalidating cache key {key}: {e}")
            return False

    def invalidate_pattern(self, pattern: str) -> int:
        """Remove all keys matching pattern."""
        if not self.redis_client:
            return 0

        try:
            keys = self.redis_client.keys(pattern)
            if keys:
                return self.redis_client.delete(*keys)
            return 0
        except redis.RedisError as e:
            logger.error(f"Error invalidating cache pattern {pattern}: {e}")
            return 0

    def get_stats(self) -> Dict[str, Any]:
        """Get cache statistics."""
        if not self.redis_client:
            return {"connected": False}

        try:
            info = self.redis_client.info()
            return {
                "connected": True,
                "used_memory": info.get("used_memory_human"),
                "keyspace_hits": info.get("keyspace_hits", 0),
                "keyspace_misses": info.get("keyspace_misses", 0),
                "connected_clients": info.get("connected_clients", 0),
                "total_commands_processed": info.get("total_commands_processed", 0)
            }
        except redis.RedisError as e:
            logger.error(f"Error getting cache stats: {e}")
            return {"connected": False, "error": str(e)}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_redis_cache.py -v`
Expected: PASS

- [ ] **Step 5: Implement Cache Manager**

```python
# pipedrive-server/caching/cache_manager.py
from typing import Any, Optional, Dict, Callable, List
from functools import wraps
import hashlib
import time
import logging
from .redis_cache import RedisCache
from ..cache import TTLCache  # Existing memory cache

logger = logging.getLogger(__name__)

class CacheManager:
    def __init__(self, redis_cache: Optional[RedisCache] = None):
        """Initialize multi-layer cache manager."""
        self.redis_cache = redis_cache
        self.memory_cache = TTLCache()
        self.hit_stats = {"l1_hits": 0, "l2_hits": 0, "misses": 0}

    def _generate_cache_key(self, func_name: str, *args, **kwargs) -> str:
        """Generate consistent cache key from function and arguments."""
        # Create a hash of the function name and arguments
        key_parts = [func_name]
        key_parts.extend(str(arg) for arg in args)
        key_parts.extend(f"{k}={v}" for k, v in sorted(kwargs.items()))
        key_string = "|".join(key_parts)
        return hashlib.md5(key_string.encode()).hexdigest()

    def get(self, key: str) -> Optional[Any]:
        """Get value from multi-layer cache (L1: memory, L2: Redis)."""
        # L1: Memory cache (fastest)
        value = self.memory_cache.get(key)
        if value is not None:
            self.hit_stats["l1_hits"] += 1
            return value

        # L2: Redis cache
        if self.redis_cache:
            value = self.redis_cache.get(key)
            if value is not None:
                # Populate L1 cache with shorter TTL
                self.memory_cache.set(key, value, ttl=300)  # 5 minutes in memory
                self.hit_stats["l2_hits"] += 1
                return value

        self.hit_stats["misses"] += 1
        return None

    def set(self, key: str, value: Any, ttl: int = 3600, memory_ttl: int = 300):
        """Set value in both cache layers."""
        # Set in L1 (memory) cache with shorter TTL
        self.memory_cache.set(key, value, ttl=min(memory_ttl, ttl))

        # Set in L2 (Redis) cache with full TTL
        if self.redis_cache:
            self.redis_cache.set(key, value, ttl=ttl)

    def invalidate(self, key: str):
        """Invalidate key in both cache layers."""
        self.memory_cache.invalidate(key)
        if self.redis_cache:
            self.redis_cache.invalidate(key)

    def invalidate_pattern(self, pattern: str):
        """Invalidate keys matching pattern in both layers."""
        # Memory cache doesn't support patterns, clear all for safety
        self.memory_cache.cache.clear()
        if self.redis_cache:
            self.redis_cache.invalidate_pattern(pattern)

    def cache_result(self, ttl: int = 3600, memory_ttl: int = 300,
                    key_prefix: str = "", invalidate_patterns: List[str] = None):
        """Decorator for caching function results."""
        def decorator(func: Callable):
            @wraps(func)
            def wrapper(*args, **kwargs):
                # Generate cache key
                cache_key = f"{key_prefix}{func.__name__}:{self._generate_cache_key(func.__name__, *args, **kwargs)}"

                # Try to get from cache
                cached_result = self.get(cache_key)
                if cached_result is not None:
                    return cached_result

                # Execute function and cache result
                result = func(*args, **kwargs)
                self.set(cache_key, result, ttl=ttl, memory_ttl=memory_ttl)

                return result

            # Add cache invalidation method to function
            def invalidate_cache(*args, **kwargs):
                cache_key = f"{key_prefix}{func.__name__}:{self._generate_cache_key(func.__name__, *args, **kwargs)}"
                self.invalidate(cache_key)

                # Invalidate related patterns if specified
                if invalidate_patterns:
                    for pattern in invalidate_patterns:
                        self.invalidate_pattern(pattern)

            wrapper.invalidate_cache = invalidate_cache
            return wrapper
        return decorator

    def get_stats(self) -> Dict[str, Any]:
        """Get comprehensive cache statistics."""
        stats = {
            "hit_stats": self.hit_stats.copy(),
            "memory_cache": {
                "size": len(self.memory_cache.cache),
                "max_size": getattr(self.memory_cache, "max_size", "unlimited")
            }
        }

        if self.redis_cache:
            stats["redis_cache"] = self.redis_cache.get_stats()

        # Calculate hit rates
        total_requests = sum(self.hit_stats.values())
        if total_requests > 0:
            stats["hit_rates"] = {
                "l1_rate": self.hit_stats["l1_hits"] / total_requests * 100,
                "l2_rate": self.hit_stats["l2_hits"] / total_requests * 100,
                "overall_rate": (self.hit_stats["l1_hits"] + self.hit_stats["l2_hits"]) / total_requests * 100
            }
        else:
            stats["hit_rates"] = {"l1_rate": 0, "l2_rate": 0, "overall_rate": 0}

        return stats
```

- [ ] **Step 6: Update configuration**

```python
# Modify pipedrive-server/config.py
import os
from typing import Optional

# Add Redis configuration
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_DB = int(os.getenv("REDIS_DB", 0))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD")

# Enhanced cache configuration
CACHE_CONFIG = {
    "redis": {
        "enabled": os.getenv("REDIS_ENABLED", "false").lower() == "true",
        "host": REDIS_HOST,
        "port": REDIS_PORT,
        "db": REDIS_DB,
        "password": REDIS_PASSWORD
    },
    "ttl": {
        "health": 30,
        "warnings": 900,      # 15 minutes
        "kpis": 1800,        # 30 minutes
        "analytics": 3600,   # 1 hour
        "reports": 7200      # 2 hours
    },
    "memory_ttl": {
        "health": 10,
        "warnings": 300,     # 5 minutes
        "kpis": 600,         # 10 minutes
        "analytics": 900,    # 15 minutes
        "reports": 1200      # 20 minutes
    }
}
```

- [ ] **Step 7: Create Redis Docker setup**

```yaml
# docker-compose.redis.yml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    container_name: pipedrive_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: >
      redis-server
      --appendonly yes
      --maxmemory 512mb
      --maxmemory-policy allkeys-lru
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3

volumes:
  redis_data:
    driver: local
```

- [ ] **Step 8: Run tests to verify implementation**

Run: `pytest tests/test_redis_cache.py tests/test_cache_manager.py -v`
Expected: PASS

- [ ] **Step 9: Commit caching infrastructure**

```bash
git add pipedrive-server/caching/ tests/test_*cache*.py docker-compose.redis.yml pipedrive-server/config.py
git commit -m "feat: implement multi-layer Redis caching infrastructure

- Add RedisCache class with connection management
- Implement CacheManager with L1(memory)/L2(Redis) layers
- Add cache decorators and intelligent invalidation
- Include Docker setup for Redis deployment
- Configure TTL settings per endpoint type"
```

---

## Chunk 2: Enhanced MCP Logging System

### Task 2: MCP-Powered Error Logging

**Files:**
- Create: `pipedrive-server/logging/mcp_logger.py`
- Create: `pipedrive-server/logging/error_aggregator.py`
- Modify: `pipedrive-server/main.py`
- Create: `tests/test_mcp_logger.py`

- [ ] **Step 1: Write MCP logger test**

```python
# tests/test_mcp_logger.py
import pytest
from unittest.mock import Mock, patch
from logging.mcp_logger import MCPLogger
from datetime import datetime

def test_mcp_logger_initialization():
    logger = MCPLogger(mcp_client=Mock())
    assert logger.mcp_client is not None
    assert logger.error_patterns == {}

def test_error_aggregation():
    mock_mcp = Mock()
    logger = MCPLogger(mcp_client=mock_mcp)

    # Log similar errors
    logger.log_error("Database timeout", {"query": "SELECT * FROM deals"}, "database")
    logger.log_error("Database timeout", {"query": "SELECT * FROM users"}, "database")

    # Should aggregate similar errors
    assert len(logger.error_aggregates) > 0
    assert mock_mcp.store_analysis.called

def test_error_pattern_detection():
    mock_mcp = Mock()
    logger = MCPLogger(mcp_client=mock_mcp)

    # Log errors with patterns
    for i in range(5):
        logger.log_error(f"API Rate limit exceeded", {"endpoint": f"/api/v1/deals?page={i}"}, "api")

    # Should detect pattern
    patterns = logger.get_error_patterns()
    assert any("rate limit" in pattern.lower() for pattern in patterns)
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_mcp_logger.py -v`
Expected: FAIL with "No module named 'logging.mcp_logger'"

- [ ] **Step 3: Implement MCP logger**

```python
# pipedrive-server/logging/mcp_logger.py
import logging
import json
import hashlib
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from collections import defaultdict, Counter
from dataclasses import dataclass, asdict
import traceback
import re

@dataclass
class ErrorEvent:
    timestamp: datetime
    error_type: str
    message: str
    context: Dict[str, Any]
    category: str
    stack_trace: Optional[str] = None
    request_id: Optional[str] = None
    user_id: Optional[str] = None
    severity: str = "error"

@dataclass
class ErrorAggregate:
    pattern_hash: str
    error_type: str
    message_pattern: str
    count: int
    first_seen: datetime
    last_seen: datetime
    contexts: List[Dict[str, Any]]
    category: str
    severity: str

class MCPLogger:
    def __init__(self, mcp_client=None, aggregation_window_minutes: int = 60):
        """Initialize MCP-powered error logger."""
        self.mcp_client = mcp_client
        self.logger = logging.getLogger(__name__)
        self.aggregation_window = timedelta(minutes=aggregation_window_minutes)
        self.error_aggregates: Dict[str, ErrorAggregate] = {}
        self.error_patterns: Dict[str, int] = defaultdict(int)
        self.severity_levels = {"debug": 1, "info": 2, "warning": 3, "error": 4, "critical": 5}

    def _normalize_error_message(self, message: str) -> str:
        """Normalize error message for pattern detection."""
        # Replace numbers, IDs, and timestamps with placeholders
        normalized = re.sub(r'\b\d+\b', '{NUMBER}', message)
        normalized = re.sub(r'\b[0-9a-f-]{36}\b', '{UUID}', normalized)
        normalized = re.sub(r'\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}\b', '{TIMESTAMP}', normalized)
        normalized = re.sub(r'\b[a-zA-Z0-9_]+@[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+\b', '{EMAIL}', normalized)
        return normalized.lower()

    def _generate_pattern_hash(self, error_type: str, normalized_message: str, category: str) -> str:
        """Generate consistent hash for error patterns."""
        pattern_string = f"{error_type}:{normalized_message}:{category}"
        return hashlib.md5(pattern_string.encode()).hexdigest()

    def log_error(self, message: str, context: Dict[str, Any] = None,
                 category: str = "general", severity: str = "error",
                 request_id: str = None, user_id: str = None) -> str:
        """Log error with MCP integration and pattern detection."""
        context = context or {}
        error_type = context.get("error_type", "UnknownError")
        stack_trace = context.get("stack_trace")

        # Create error event
        error_event = ErrorEvent(
            timestamp=datetime.now(),
            error_type=error_type,
            message=message,
            context=context,
            category=category,
            stack_trace=stack_trace,
            request_id=request_id,
            user_id=user_id,
            severity=severity
        )

        # Pattern detection and aggregation
        normalized_message = self._normalize_error_message(message)
        pattern_hash = self._generate_pattern_hash(error_type, normalized_message, category)

        # Update pattern count
        self.error_patterns[normalized_message] += 1

        # Aggregate similar errors
        if pattern_hash in self.error_aggregates:
            aggregate = self.error_aggregates[pattern_hash]
            aggregate.count += 1
            aggregate.last_seen = error_event.timestamp
            aggregate.contexts.append(context)

            # Escalate severity if pattern repeats frequently
            if aggregate.count >= 10:
                aggregate.severity = "critical"
            elif aggregate.count >= 5:
                aggregate.severity = "error"
        else:
            self.error_aggregates[pattern_hash] = ErrorAggregate(
                pattern_hash=pattern_hash,
                error_type=error_type,
                message_pattern=normalized_message,
                count=1,
                first_seen=error_event.timestamp,
                last_seen=error_event.timestamp,
                contexts=[context],
                category=category,
                severity=severity
            )

        # Store in MCP if available
        if self.mcp_client:
            try:
                # Store individual error event
                self.mcp_client.store_analysis(
                    analysis_type="error_event",
                    data=asdict(error_event),
                    metadata={"pattern_hash": pattern_hash, "category": category}
                )

                # Store updated aggregate
                aggregate = self.error_aggregates[pattern_hash]
                self.mcp_client.store_analysis(
                    analysis_type="error_aggregate",
                    data=asdict(aggregate),
                    metadata={"pattern_hash": pattern_hash, "urgency": self._get_urgency_score(aggregate)}
                )

            except Exception as e:
                self.logger.error(f"Failed to store error in MCP: {e}")

        # Log to standard logger
        log_level = getattr(logging, severity.upper(), logging.ERROR)
        self.logger.log(log_level, f"[{category}] {message}", extra={
            "error_event": asdict(error_event),
            "pattern_hash": pattern_hash,
            "request_id": request_id
        })

        return pattern_hash

    def _get_urgency_score(self, aggregate: ErrorAggregate) -> int:
        """Calculate urgency score based on frequency, recency, and severity."""
        base_score = self.severity_levels.get(aggregate.severity, 3)

        # Frequency multiplier
        if aggregate.count >= 50:
            frequency_multiplier = 3
        elif aggregate.count >= 20:
            frequency_multiplier = 2.5
        elif aggregate.count >= 10:
            frequency_multiplier = 2
        elif aggregate.count >= 5:
            frequency_multiplier = 1.5
        else:
            frequency_multiplier = 1

        # Recency multiplier
        time_since_last = datetime.now() - aggregate.last_seen
        if time_since_last < timedelta(minutes=5):
            recency_multiplier = 2
        elif time_since_last < timedelta(minutes=30):
            recency_multiplier = 1.5
        else:
            recency_multiplier = 1

        return int(base_score * frequency_multiplier * recency_multiplier)

    def get_error_patterns(self, min_count: int = 3) -> List[Dict[str, Any]]:
        """Get detected error patterns with analysis."""
        patterns = []
        for pattern, count in self.error_patterns.items():
            if count >= min_count:
                patterns.append({
                    "pattern": pattern,
                    "count": count,
                    "severity": "critical" if count >= 10 else "high" if count >= 5 else "medium"
                })
        return sorted(patterns, key=lambda x: x["count"], reverse=True)

    def get_error_summary(self, hours: int = 24) -> Dict[str, Any]:
        """Get comprehensive error summary for the specified time window."""
        cutoff_time = datetime.now() - timedelta(hours=hours)

        recent_aggregates = [
            agg for agg in self.error_aggregates.values()
            if agg.last_seen >= cutoff_time
        ]

        # Category breakdown
        category_counts = Counter(agg.category for agg in recent_aggregates)
        severity_counts = Counter(agg.severity for agg in recent_aggregates)

        # Top error types
        error_type_counts = Counter(agg.error_type for agg in recent_aggregates)

        return {
            "time_window_hours": hours,
            "total_error_patterns": len(recent_aggregates),
            "total_occurrences": sum(agg.count for agg in recent_aggregates),
            "categories": dict(category_counts),
            "severities": dict(severity_counts),
            "top_error_types": dict(error_type_counts.most_common(10)),
            "critical_patterns": [
                {
                    "pattern": agg.message_pattern,
                    "count": agg.count,
                    "category": agg.category,
                    "urgency": self._get_urgency_score(agg)
                }
                for agg in recent_aggregates
                if agg.severity == "critical"
            ]
        }

    def create_error_alert(self, pattern_hash: str) -> Optional[Dict[str, Any]]:
        """Create alert for critical error patterns."""
        if pattern_hash not in self.error_aggregates:
            return None

        aggregate = self.error_aggregates[pattern_hash]
        urgency = self._get_urgency_score(aggregate)

        if urgency >= 8:  # High urgency threshold
            return {
                "alert_type": "critical_error_pattern",
                "pattern_hash": pattern_hash,
                "message": f"Critical error pattern detected: {aggregate.message_pattern}",
                "count": aggregate.count,
                "category": aggregate.category,
                "urgency_score": urgency,
                "first_seen": aggregate.first_seen.isoformat(),
                "last_seen": aggregate.last_seen.isoformat(),
                "recommended_action": self._get_recommended_action(aggregate)
            }

        return None

    def _get_recommended_action(self, aggregate: ErrorAggregate) -> str:
        """Get recommended action based on error pattern."""
        if "database" in aggregate.category.lower():
            return "Check database connection and query performance"
        elif "api" in aggregate.category.lower():
            return "Investigate API rate limits and external service status"
        elif "auth" in aggregate.category.lower():
            return "Review authentication configuration and token validity"
        elif "cache" in aggregate.category.lower():
            return "Check cache service health and memory usage"
        else:
            return "Review application logs and system resources"
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_mcp_logger.py -v`
Expected: PASS

- [ ] **Step 5: Implement error aggregation middleware**

```python
# pipedrive-server/logging/error_aggregator.py
from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
import traceback
import time
from typing import Callable
from .mcp_logger import MCPLogger

class ErrorAggregatorMiddleware:
    def __init__(self, mcp_logger: MCPLogger):
        self.mcp_logger = mcp_logger

    async def __call__(self, request: Request, call_next: Callable) -> JSONResponse:
        """Middleware to catch and log all errors with MCP integration."""
        start_time = time.time()
        request_id = getattr(request.state, 'request_id', None)

        try:
            response = await call_next(request)

            # Log slow requests
            duration = time.time() - start_time
            if duration > 5.0:  # 5 second threshold
                self.mcp_logger.log_error(
                    message=f"Slow request detected: {request.url.path}",
                    context={
                        "duration_seconds": duration,
                        "method": request.method,
                        "path": request.url.path,
                        "query_params": dict(request.query_params),
                        "error_type": "PerformanceWarning"
                    },
                    category="performance",
                    severity="warning",
                    request_id=request_id
                )

            return response

        except HTTPException as e:
            # Log HTTP exceptions
            self.mcp_logger.log_error(
                message=f"HTTP {e.status_code}: {e.detail}",
                context={
                    "status_code": e.status_code,
                    "detail": e.detail,
                    "method": request.method,
                    "path": request.url.path,
                    "error_type": "HTTPException"
                },
                category="http_error",
                severity="warning" if e.status_code < 500 else "error",
                request_id=request_id
            )
            raise

        except Exception as e:
            # Log unexpected exceptions
            error_traceback = traceback.format_exc()

            pattern_hash = self.mcp_logger.log_error(
                message=f"Unhandled exception: {str(e)}",
                context={
                    "exception_type": type(e).__name__,
                    "stack_trace": error_traceback,
                    "method": request.method,
                    "path": request.url.path,
                    "query_params": dict(request.query_params),
                    "error_type": type(e).__name__
                },
                category="application_error",
                severity="error",
                request_id=request_id
            )

            # Check if alert should be created
            alert = self.mcp_logger.create_error_alert(pattern_hash)
            if alert:
                # Could integrate with notification system here
                pass

            # Return error response
            return JSONResponse(
                status_code=500,
                content={
                    "error": "Internal server error",
                    "message": "An unexpected error occurred",
                    "pattern_hash": pattern_hash,
                    "request_id": request_id
                }
            )
```

- [ ] **Step 6: Integrate MCP logging in main.py**

```python
# Modify pipedrive-server/main.py (add these sections)

from logging.mcp_logger import MCPLogger
from logging.error_aggregator import ErrorAggregatorMiddleware
from mcp_client import MCPClient  # Assuming existing MCP client

# Add after app initialization
if MCP_ENABLED:
    try:
        mcp_client = MCPClient()  # Your existing MCP client
        mcp_logger = MCPLogger(mcp_client=mcp_client)
        app.add_middleware(ErrorAggregatorMiddleware, mcp_logger=mcp_logger)
        logger.info("MCP error logging enabled")
    except Exception as e:
        logger.error(f"Failed to initialize MCP logging: {e}")
        mcp_logger = MCPLogger()  # Fallback without MCP
else:
    mcp_logger = MCPLogger()

# Add new endpoints for error monitoring
@app.get("/admin/errors/summary")
async def get_error_summary(hours: int = 24):
    """Get error summary for monitoring dashboard."""
    return mcp_logger.get_error_summary(hours=hours)

@app.get("/admin/errors/patterns")
async def get_error_patterns(min_count: int = 3):
    """Get detected error patterns."""
    return mcp_logger.get_error_patterns(min_count=min_count)

@app.get("/admin/errors/aggregates")
async def get_error_aggregates(category: str = None):
    """Get error aggregates by category."""
    aggregates = list(mcp_logger.error_aggregates.values())
    if category:
        aggregates = [agg for agg in aggregates if agg.category == category]

    return [
        {
            "pattern_hash": agg.pattern_hash,
            "error_type": agg.error_type,
            "message_pattern": agg.message_pattern,
            "count": agg.count,
            "category": agg.category,
            "severity": agg.severity,
            "first_seen": agg.first_seen.isoformat(),
            "last_seen": agg.last_seen.isoformat(),
            "urgency_score": mcp_logger._get_urgency_score(agg)
        }
        for agg in sorted(aggregates, key=lambda x: x.count, reverse=True)
    ]
```

- [ ] **Step 7: Run integration tests**

Run: `pytest tests/test_mcp_logger.py tests/test_error_aggregator.py -v`
Expected: PASS

- [ ] **Step 8: Commit enhanced logging**

```bash
git add pipedrive-server/logging/ tests/test_*logger*.py pipedrive-server/main.py
git commit -m "feat: implement MCP-powered error logging and aggregation

- Add MCPLogger with pattern detection and error aggregation
- Implement ErrorAggregatorMiddleware for automatic error capture
- Add error monitoring endpoints for admin dashboard
- Include intelligent error classification and urgency scoring
- Integrate with existing MCP client for persistent analysis"
```

---

## Chunk 3: Widget Customization System

### Task 3: Customizable Dashboard Widgets

**Files:**
- Create: `pipedrive-server/widgets/widget_manager.py`
- Create: `pipedrive-server/widgets/widget_models.py`
- Create: `tests/test_widget_models.py`
- Create: `tests/test_widget_manager.py`

- [ ] **Step 1: Write widget models test**

```python
# tests/test_widget_models.py
import pytest
from widgets.widget_models import Widget, WidgetConfig, Dashboard, WidgetType

def test_widget_creation():
    widget = Widget(
        id="sla-alerts",
        type=WidgetType.CHART,
        title="SLA Alerts",
        config=WidgetConfig(
            endpoint="/warnings",
            chart_type="bar",
            refresh_interval=300
        ),
        position={"x": 0, "y": 0, "width": 6, "height": 4}
    )
    assert widget.id == "sla-alerts"
    assert widget.type == WidgetType.CHART
    assert widget.config.refresh_interval == 300

def test_dashboard_widget_management():
    dashboard = Dashboard(user_id="user123", widgets=[])

    widget = Widget(
        id="kpi-summary",
        type=WidgetType.METRIC,
        title="KPI Summary",
        config=WidgetConfig(endpoint="/kpis"),
        position={"x": 6, "y": 0, "width": 6, "height": 2}
    )

    dashboard.add_widget(widget)
    assert len(dashboard.widgets) == 1
    assert dashboard.get_widget("kpi-summary") == widget
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_widget_models.py -v`
Expected: FAIL with "No module named 'widgets.widget_models'"

- [ ] **Step 3: Implement widget models**

```python
# pipedrive-server/widgets/widget_models.py
from enum import Enum
from typing import Dict, Any, List, Optional, Union
from pydantic import BaseModel, Field
from datetime import datetime
import uuid

class WidgetType(str, Enum):
    CHART = "chart"
    METRIC = "metric"
    TABLE = "table"
    ALERT = "alert"
    TEXT = "text"
    IFRAME = "iframe"

class ChartType(str, Enum):
    LINE = "line"
    BAR = "bar"
    PIE = "pie"
    DOUGHNUT = "doughnut"
    AREA = "area"

class WidgetConfig(BaseModel):
    endpoint: str = Field(..., description="API endpoint to fetch data")
    refresh_interval: int = Field(default=300, description="Refresh interval in seconds")
    chart_type: Optional[ChartType] = Field(default=None, description="Chart type for chart widgets")
    filters: Dict[str, Any] = Field(default_factory=dict, description="Applied filters")
    display_options: Dict[str, Any] = Field(default_factory=dict, description="Display customization")
    color_scheme: str = Field(default="default", description="Color scheme name")
    show_legend: bool = Field(default=True, description="Show chart legend")
    show_grid: bool = Field(default=True, description="Show chart grid")
    animation: bool = Field(default=True, description="Enable animations")

    class Config:
        use_enum_values = True

class WidgetPosition(BaseModel):
    x: int = Field(..., ge=0, description="X coordinate in grid")
    y: int = Field(..., ge=0, description="Y coordinate in grid")
    width: int = Field(..., ge=1, le=12, description="Widget width (1-12 grid units)")
    height: int = Field(..., ge=1, le=8, description="Widget height (1-8 grid units)")

class Widget(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), description="Unique widget ID")
    type: WidgetType = Field(..., description="Widget type")
    title: str = Field(..., description="Widget title")
    config: WidgetConfig = Field(..., description="Widget configuration")
    position: WidgetPosition = Field(..., description="Widget position and size")
    created_at: datetime = Field(default_factory=datetime.now, description="Creation timestamp")
    updated_at: datetime = Field(default_factory=datetime.now, description="Last update timestamp")
    is_visible: bool = Field(default=True, description="Widget visibility")

    class Config:
        use_enum_values = True

class Dashboard(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), description="Dashboard ID")
    user_id: str = Field(..., description="Owner user ID")
    name: str = Field(default="My Dashboard", description="Dashboard name")
    widgets: List[Widget] = Field(default_factory=list, description="Dashboard widgets")
    layout_config: Dict[str, Any] = Field(default_factory=dict, description="Layout configuration")
    created_at: datetime = Field(default_factory=datetime.now, description="Creation timestamp")
    updated_at: datetime = Field(default_factory=datetime.now, description="Last update timestamp")
    is_shared: bool = Field(default=False, description="Dashboard sharing status")

    def add_widget(self, widget: Widget) -> None:
        """Add widget to dashboard."""
        # Check for position conflicts
        if self._has_position_conflict(widget.position):
            raise ValueError(f"Position conflict for widget at ({widget.position.x}, {widget.position.y})")

        self.widgets.append(widget)
        self.updated_at = datetime.now()

    def remove_widget(self, widget_id: str) -> bool:
        """Remove widget by ID."""
        for i, widget in enumerate(self.widgets):
            if widget.id == widget_id:
                del self.widgets[i]
                self.updated_at = datetime.now()
                return True
        return False

    def get_widget(self, widget_id: str) -> Optional[Widget]:
        """Get widget by ID."""
        for widget in self.widgets:
            if widget.id == widget_id:
                return widget
        return None

    def update_widget(self, widget_id: str, updates: Dict[str, Any]) -> bool:
        """Update widget properties."""
        widget = self.get_widget(widget_id)
        if not widget:
            return False

        for key, value in updates.items():
            if hasattr(widget, key):
                setattr(widget, key, value)

        widget.updated_at = datetime.now()
        self.updated_at = datetime.now()
        return True

    def move_widget(self, widget_id: str, new_position: WidgetPosition) -> bool:
        """Move widget to new position."""
        widget = self.get_widget(widget_id)
        if not widget:
            return False

        # Temporarily remove widget to check conflicts
        old_position = widget.position
        widget.position = new_position

        if self._has_position_conflict(new_position, exclude_widget_id=widget_id):
            widget.position = old_position  # Restore original position
            raise ValueError(f"Position conflict at ({new_position.x}, {new_position.y})")

        widget.updated_at = datetime.now()
        self.updated_at = datetime.now()
        return True

    def _has_position_conflict(self, position: WidgetPosition, exclude_widget_id: str = None) -> bool:
        """Check if position conflicts with existing widgets."""
        for widget in self.widgets:
            if exclude_widget_id and widget.id == exclude_widget_id:
                continue

            # Check if rectangles overlap
            if (position.x < widget.position.x + widget.position.width and
                position.x + position.width > widget.position.x and
                position.y < widget.position.y + widget.position.height and
                position.y + position.height > widget.position.y):
                return True

        return False

    def get_layout_bounds(self) -> Dict[str, int]:
        """Get the bounds of the current layout."""
        if not self.widgets:
            return {"width": 0, "height": 0}

        max_x = max(w.position.x + w.position.width for w in self.widgets)
        max_y = max(w.position.y + w.position.height for w in self.widgets)

        return {"width": max_x, "height": max_y}

# Predefined widget templates
WIDGET_TEMPLATES = {
    "sla_alerts": Widget(
        type=WidgetType.CHART,
        title="SLA Violations",
        config=WidgetConfig(
            endpoint="/warnings",
            chart_type=ChartType.BAR,
            filters={"rule_code": "SLA_*"},
            refresh_interval=300,
            color_scheme="danger"
        ),
        position=WidgetPosition(x=0, y=0, width=6, height=4)
    ),
    "kpi_summary": Widget(
        type=WidgetType.METRIC,
        title="KPI Summary",
        config=WidgetConfig(
            endpoint="/kpis",
            refresh_interval=600,
            display_options={"show_trend": True, "compact": False}
        ),
        position=WidgetPosition(x=6, y=0, width=6, height=2)
    ),
    "squad_balance": Widget(
        type=WidgetType.TABLE,
        title="Squad Balance",
        config=WidgetConfig(
            endpoint="/squad/balance",
            refresh_interval=900,
            display_options={"sortable": True, "pagination": True}
        ),
        position=WidgetPosition(x=0, y=4, width=12, height=4)
    ),
    "critical_alerts": Widget(
        type=WidgetType.ALERT,
        title="Critical Alerts",
        config=WidgetConfig(
            endpoint="/warnings",
            filters={"severity": "critical"},
            refresh_interval=60,
            color_scheme="danger",
            display_options={"auto_refresh": True, "sound_alert": True}
        ),
        position=WidgetPosition(x=6, y=2, width=6, height=2)
    )
}
```

- [ ] **Step 4: Implement widget manager**

```python
# pipedrive-server/widgets/widget_manager.py
from typing import Dict, List, Optional, Any
import json
import sqlite3
from pathlib import Path
from .widget_models import Widget, Dashboard, WidgetPosition, WIDGET_TEMPLATES
from ..caching.cache_manager import CacheManager
import logging

logger = logging.getLogger(__name__)

class WidgetManager:
    def __init__(self, db_path: str = "widgets.db", cache_manager: CacheManager = None):
        """Initialize widget manager with SQLite storage."""
        self.db_path = Path(db_path)
        self.cache_manager = cache_manager
        self._init_database()

    def _init_database(self):
        """Initialize SQLite database for widget storage."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS dashboards (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    widgets_json TEXT NOT NULL,
                    layout_config_json TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    is_shared BOOLEAN DEFAULT FALSE
                )
            """)

            conn.execute("""
                CREATE TABLE IF NOT EXISTS widget_templates (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    widget_json TEXT NOT NULL,
                    category TEXT DEFAULT 'custom',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            # Create indexes
            conn.execute("CREATE INDEX IF NOT EXISTS idx_dashboards_user_id ON dashboards(user_id)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_widget_templates_category ON widget_templates(category)")

    def create_dashboard(self, user_id: str, name: str = "My Dashboard") -> Dashboard:
        """Create new dashboard for user."""
        dashboard = Dashboard(user_id=user_id, name=name)

        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                INSERT INTO dashboards (id, user_id, name, widgets_json, layout_config_json)
                VALUES (?, ?, ?, ?, ?)
            """, (
                dashboard.id,
                dashboard.user_id,
                dashboard.name,
                json.dumps([w.dict() for w in dashboard.widgets]),
                json.dumps(dashboard.layout_config)
            ))

        # Invalidate cache
        if self.cache_manager:
            self.cache_manager.invalidate_pattern(f"dashboard:user:{user_id}:*")

        return dashboard

    def get_dashboard(self, dashboard_id: str, user_id: str = None) -> Optional[Dashboard]:
        """Get dashboard by ID with optional user verification."""
        cache_key = f"dashboard:id:{dashboard_id}"

        # Try cache first
        if self.cache_manager:
            cached = self.cache_manager.get(cache_key)
            if cached and (not user_id or cached.get("user_id") == user_id):
                return Dashboard(**cached)

        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            query = "SELECT * FROM dashboards WHERE id = ?"
            params = [dashboard_id]

            if user_id:
                query += " AND user_id = ?"
                params.append(user_id)

            result = conn.execute(query, params).fetchone()

        if not result:
            return None

        # Parse widgets
        widgets = []
        for widget_data in json.loads(result["widgets_json"]):
            widgets.append(Widget(**widget_data))

        dashboard = Dashboard(
            id=result["id"],
            user_id=result["user_id"],
            name=result["name"],
            widgets=widgets,
            layout_config=json.loads(result["layout_config_json"] or "{}"),
            created_at=result["created_at"],
            updated_at=result["updated_at"],
            is_shared=bool(result["is_shared"])
        )

        # Cache result
        if self.cache_manager:
            self.cache_manager.set(cache_key, dashboard.dict(), ttl=1800)  # 30 minutes

        return dashboard

    def get_user_dashboards(self, user_id: str) -> List[Dashboard]:
        """Get all dashboards for a user."""
        cache_key = f"dashboard:user:{user_id}:all"

        # Try cache first
        if self.cache_manager:
            cached = self.cache_manager.get(cache_key)
            if cached:
                return [Dashboard(**d) for d in cached]

        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            results = conn.execute(
                "SELECT * FROM dashboards WHERE user_id = ? ORDER BY updated_at DESC",
                [user_id]
            ).fetchall()

        dashboards = []
        for result in results:
            widgets = [Widget(**w) for w in json.loads(result["widgets_json"])]
            dashboard = Dashboard(
                id=result["id"],
                user_id=result["user_id"],
                name=result["name"],
                widgets=widgets,
                layout_config=json.loads(result["layout_config_json"] or "{}"),
                created_at=result["created_at"],
                updated_at=result["updated_at"],
                is_shared=bool(result["is_shared"])
            )
            dashboards.append(dashboard)

        # Cache result
        if self.cache_manager:
            self.cache_manager.set(cache_key, [d.dict() for d in dashboards], ttl=900)  # 15 minutes

        return dashboards

    def update_dashboard(self, dashboard: Dashboard) -> bool:
        """Update existing dashboard."""
        with sqlite3.connect(self.db_path) as conn:
            result = conn.execute("""
                UPDATE dashboards
                SET name = ?, widgets_json = ?, layout_config_json = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND user_id = ?
            """, (
                dashboard.name,
                json.dumps([w.dict() for w in dashboard.widgets]),
                json.dumps(dashboard.layout_config),
                dashboard.id,
                dashboard.user_id
            ))

        # Invalidate cache
        if self.cache_manager:
            self.cache_manager.invalidate_pattern(f"dashboard:*{dashboard.id}*")
            self.cache_manager.invalidate_pattern(f"dashboard:user:{dashboard.user_id}:*")

        return result.rowcount > 0

    def add_widget(self, dashboard_id: str, user_id: str, widget: Widget) -> bool:
        """Add widget to dashboard."""
        dashboard = self.get_dashboard(dashboard_id, user_id)
        if not dashboard:
            return False

        try:
            dashboard.add_widget(widget)
            return self.update_dashboard(dashboard)
        except ValueError as e:
            logger.error(f"Failed to add widget: {e}")
            return False

    def remove_widget(self, dashboard_id: str, user_id: str, widget_id: str) -> bool:
        """Remove widget from dashboard."""
        dashboard = self.get_dashboard(dashboard_id, user_id)
        if not dashboard:
            return False

        if dashboard.remove_widget(widget_id):
            return self.update_dashboard(dashboard)
        return False

    def move_widget(self, dashboard_id: str, user_id: str, widget_id: str, new_position: WidgetPosition) -> bool:
        """Move widget to new position."""
        dashboard = self.get_dashboard(dashboard_id, user_id)
        if not dashboard:
            return False

        try:
            if dashboard.move_widget(widget_id, new_position):
                return self.update_dashboard(dashboard)
        except ValueError as e:
            logger.error(f"Failed to move widget: {e}")
            return False

        return False

    def get_widget_templates(self, category: str = None) -> List[Dict[str, Any]]:
        """Get available widget templates."""
        templates = []

        # Add built-in templates
        for template_id, widget in WIDGET_TEMPLATES.items():
            templates.append({
                "id": template_id,
                "name": widget.title,
                "widget": widget.dict(),
                "category": "built-in"
            })

        # Add custom templates from database
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            query = "SELECT * FROM widget_templates"
            params = []

            if category and category != "built-in":
                query += " WHERE category = ?"
                params.append(category)

            results = conn.execute(query, params).fetchall()

        for result in results:
            templates.append({
                "id": result["id"],
                "name": result["name"],
                "widget": json.loads(result["widget_json"]),
                "category": result["category"]
            })

        # Filter by category if specified
        if category:
            templates = [t for t in templates if t["category"] == category]

        return templates

    def create_widget_from_template(self, template_id: str, position: WidgetPosition,
                                  customizations: Dict[str, Any] = None) -> Widget:
        """Create widget instance from template."""
        # Check built-in templates first
        if template_id in WIDGET_TEMPLATES:
            widget = WIDGET_TEMPLATES[template_id].copy(deep=True)
        else:
            # Check custom templates
            with sqlite3.connect(self.db_path) as conn:
                result = conn.execute(
                    "SELECT widget_json FROM widget_templates WHERE id = ?",
                    [template_id]
                ).fetchone()

            if not result:
                raise ValueError(f"Template {template_id} not found")

            widget = Widget(**json.loads(result[0]))

        # Apply position and customizations
        widget.position = position
        if customizations:
            for key, value in customizations.items():
                if hasattr(widget, key):
                    setattr(widget, key, value)
                elif hasattr(widget.config, key):
                    setattr(widget.config, key, value)

        return widget

    def save_widget_as_template(self, widget: Widget, template_name: str, category: str = "custom") -> str:
        """Save widget as reusable template."""
        template_id = f"custom_{template_name.lower().replace(' ', '_')}"

        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                INSERT OR REPLACE INTO widget_templates (id, name, widget_json, category)
                VALUES (?, ?, ?, ?)
            """, (template_id, template_name, json.dumps(widget.dict()), category))

        return template_id
```

- [ ] **Step 5: Run tests to verify implementation**

Run: `pytest tests/test_widget_models.py tests/test_widget_manager.py -v`
Expected: PASS

- [ ] **Step 6: Commit widget backend**

```bash
git add pipedrive-server/widgets/ tests/test_widget*.py
git commit -m "feat: implement customizable widget system backend

- Add Widget, Dashboard, and WidgetConfig models with position management
- Implement WidgetManager with SQLite storage and caching
- Add widget templates system for quick dashboard setup
- Include drag-and-drop position validation and conflict detection
- Support custom widget templates and built-in presets"
```

---

## Chunk 4: Frontend Widget Customization

### Task 4: React Dashboard Customization Components

**Files:**
- Create: `anibal-dashboard/src/types/widget.ts`
- Create: `anibal-dashboard/src/services/widgetApi.ts`
- Create: `anibal-dashboard/src/hooks/useCustomization.ts`
- Create: `anibal-dashboard/src/components/CustomizableGrid.tsx`
- Create: `anibal-dashboard/src/components/WidgetCustomizer.tsx`

- [ ] **Step 1: Create widget types**

```typescript
# anibal-dashboard/src/types/widget.ts
export enum WidgetType {
  CHART = 'chart',
  METRIC = 'metric',
  TABLE = 'table',
  ALERT = 'alert',
  TEXT = 'text',
  IFRAME = 'iframe'
}

export enum ChartType {
  LINE = 'line',
  BAR = 'bar',
  PIE = 'pie',
  DOUGHNUT = 'doughnut',
  AREA = 'area'
}

export interface WidgetPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WidgetConfig {
  endpoint: string;
  refresh_interval: number;
  chart_type?: ChartType;
  filters: Record<string, any>;
  display_options: Record<string, any>;
  color_scheme: string;
  show_legend: boolean;
  show_grid: boolean;
  animation: boolean;
}

export interface Widget {
  id: string;
  type: WidgetType;
  title: string;
  config: WidgetConfig;
  position: WidgetPosition;
  created_at: string;
  updated_at: string;
  is_visible: boolean;
}

export interface Dashboard {
  id: string;
  user_id: string;
  name: string;
  widgets: Widget[];
  layout_config: Record<string, any>;
  created_at: string;
  updated_at: string;
  is_shared: boolean;
}

export interface WidgetTemplate {
  id: string;
  name: string;
  widget: Omit<Widget, 'id' | 'created_at' | 'updated_at'>;
  category: string;
}

export interface GridItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
  static?: boolean;
  isDraggable?: boolean;
  isResizable?: boolean;
}
```

- [ ] **Step 2: Implement widget API service**

```typescript
# anibal-dashboard/src/services/widgetApi.ts
import { Dashboard, Widget, WidgetTemplate, WidgetPosition } from '../types/widget';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5051';

class WidgetApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'WidgetApiError';
  }
}

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
    throw new WidgetApiError(response.status, errorData.message || response.statusText);
  }
  return response.json();
};

export const widgetApi = {
  // Dashboard operations
  async getDashboards(userId: string): Promise<Dashboard[]> {
    const response = await fetch(`${API_BASE}/api/dashboards?user_id=${userId}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse<Dashboard[]>(response);
  },

  async getDashboard(dashboardId: string, userId?: string): Promise<Dashboard> {
    const url = new URL(`${API_BASE}/api/dashboards/${dashboardId}`);
    if (userId) {
      url.searchParams.set('user_id', userId);
    }

    const response = await fetch(url.toString(), {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse<Dashboard>(response);
  },

  async createDashboard(userId: string, name: string): Promise<Dashboard> {
    const response = await fetch(`${API_BASE}/api/dashboards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, name })
    });
    return handleResponse<Dashboard>(response);
  },

  async updateDashboard(dashboard: Dashboard): Promise<Dashboard> {
    const response = await fetch(`${API_BASE}/api/dashboards/${dashboard.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dashboard)
    });
    return handleResponse<Dashboard>(response);
  },

  // Widget operations
  async addWidget(dashboardId: string, userId: string, widget: Omit<Widget, 'id' | 'created_at' | 'updated_at'>): Promise<Widget> {
    const response = await fetch(`${API_BASE}/api/dashboards/${dashboardId}/widgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, widget })
    });
    return handleResponse<Widget>(response);
  },

  async updateWidget(dashboardId: string, userId: string, widgetId: string, updates: Partial<Widget>): Promise<Widget> {
    const response = await fetch(`${API_BASE}/api/dashboards/${dashboardId}/widgets/${widgetId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, updates })
    });
    return handleResponse<Widget>(response);
  },

  async moveWidget(dashboardId: string, userId: string, widgetId: string, newPosition: WidgetPosition): Promise<Widget> {
    const response = await fetch(`${API_BASE}/api/dashboards/${dashboardId}/widgets/${widgetId}/move`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, position: newPosition })
    });
    return handleResponse<Widget>(response);
  },

  async removeWidget(dashboardId: string, userId: string, widgetId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/api/dashboards/${dashboardId}/widgets/${widgetId}?user_id=${userId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new WidgetApiError(response.status, errorData.message || response.statusText);
    }
  },

  // Template operations
  async getWidgetTemplates(category?: string): Promise<WidgetTemplate[]> {
    const url = new URL(`${API_BASE}/api/widget-templates`);
    if (category) {
      url.searchParams.set('category', category);
    }

    const response = await fetch(url.toString(), {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse<WidgetTemplate[]>(response);
  },

  async createWidgetFromTemplate(templateId: string, position: WidgetPosition, customizations?: Record<string, any>): Promise<Widget> {
    const response = await fetch(`${API_BASE}/api/widget-templates/${templateId}/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ position, customizations })
    });
    return handleResponse<Widget>(response);
  },

  // Widget data fetching
  async getWidgetData(endpoint: string, filters?: Record<string, any>): Promise<any> {
    const url = new URL(`${API_BASE}${endpoint}`);
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        url.searchParams.set(key, String(value));
      });
    }

    const response = await fetch(url.toString(), {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse<any>(response);
  }
};

export { WidgetApiError };
```

- [ ] **Step 3: Implement customization hook**

```typescript
# anibal-dashboard/src/hooks/useCustomization.ts
import { useState, useCallback, useEffect } from 'react';
import { Dashboard, Widget, WidgetTemplate, WidgetPosition } from '../types/widget';
import { widgetApi, WidgetApiError } from '../services/widgetApi';

interface CustomizationState {
  dashboards: Dashboard[];
  currentDashboard: Dashboard | null;
  isLoading: boolean;
  error: string | null;
  isCustomizing: boolean;
}

export const useCustomization = (userId: string) => {
  const [state, setState] = useState<CustomizationState>({
    dashboards: [],
    currentDashboard: null,
    isLoading: false,
    error: null,
    isCustomizing: false
  });

  const setLoading = (loading: boolean) => {
    setState(prev => ({ ...prev, isLoading: loading }));
  };

  const setError = (error: string | null) => {
    setState(prev => ({ ...prev, error }));
  };

  // Load user dashboards
  const loadDashboards = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const dashboards = await widgetApi.getDashboards(userId);
      setState(prev => ({
        ...prev,
        dashboards,
        currentDashboard: dashboards[0] || null,
        isLoading: false
      }));
    } catch (error) {
      console.error('Failed to load dashboards:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to load dashboards');
      setLoading(false);
    }
  }, [userId]);

  // Load specific dashboard
  const loadDashboard = useCallback(async (dashboardId: string) => {
    setLoading(true);
    setError(null);

    try {
      const dashboard = await widgetApi.getDashboard(dashboardId, userId);
      setState(prev => ({
        ...prev,
        currentDashboard: dashboard,
        isLoading: false
      }));
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to load dashboard');
      setLoading(false);
    }
  }, [userId]);

  // Create new dashboard
  const createDashboard = useCallback(async (name: string) => {
    setLoading(true);
    setError(null);

    try {
      const newDashboard = await widgetApi.createDashboard(userId, name);
      setState(prev => ({
        ...prev,
        dashboards: [newDashboard, ...prev.dashboards],
        currentDashboard: newDashboard,
        isLoading: false
      }));
      return newDashboard;
    } catch (error) {
      console.error('Failed to create dashboard:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to create dashboard');
      setLoading(false);
      return null;
    }
  }, [userId]);

  // Add widget to current dashboard
  const addWidget = useCallback(async (widget: Omit<Widget, 'id' | 'created_at' | 'updated_at'>) => {
    if (!state.currentDashboard) {
      setError('No dashboard selected');
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const newWidget = await widgetApi.addWidget(state.currentDashboard.id, userId, widget);

      setState(prev => ({
        ...prev,
        currentDashboard: prev.currentDashboard ? {
          ...prev.currentDashboard,
          widgets: [...prev.currentDashboard.widgets, newWidget]
        } : null,
        isLoading: false
      }));

      return newWidget;
    } catch (error) {
      console.error('Failed to add widget:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to add widget');
      setLoading(false);
      return null;
    }
  }, [state.currentDashboard, userId]);

  // Update widget
  const updateWidget = useCallback(async (widgetId: string, updates: Partial<Widget>) => {
    if (!state.currentDashboard) {
      setError('No dashboard selected');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const updatedWidget = await widgetApi.updateWidget(
        state.currentDashboard.id,
        userId,
        widgetId,
        updates
      );

      setState(prev => ({
        ...prev,
        currentDashboard: prev.currentDashboard ? {
          ...prev.currentDashboard,
          widgets: prev.currentDashboard.widgets.map(w =>
            w.id === widgetId ? { ...w, ...updatedWidget } : w
          )
        } : null,
        isLoading: false
      }));

      return true;
    } catch (error) {
      console.error('Failed to update widget:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to update widget');
      setLoading(false);
      return false;
    }
  }, [state.currentDashboard, userId]);

  // Move widget
  const moveWidget = useCallback(async (widgetId: string, newPosition: WidgetPosition) => {
    if (!state.currentDashboard) {
      setError('No dashboard selected');
      return false;
    }

    try {
      await widgetApi.moveWidget(state.currentDashboard.id, userId, widgetId, newPosition);

      setState(prev => ({
        ...prev,
        currentDashboard: prev.currentDashboard ? {
          ...prev.currentDashboard,
          widgets: prev.currentDashboard.widgets.map(w =>
            w.id === widgetId ? { ...w, position: newPosition } : w
          )
        } : null
      }));

      return true;
    } catch (error) {
      console.error('Failed to move widget:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to move widget');
      return false;
    }
  }, [state.currentDashboard, userId]);

  // Remove widget
  const removeWidget = useCallback(async (widgetId: string) => {
    if (!state.currentDashboard) {
      setError('No dashboard selected');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      await widgetApi.removeWidget(state.currentDashboard.id, userId, widgetId);

      setState(prev => ({
        ...prev,
        currentDashboard: prev.currentDashboard ? {
          ...prev.currentDashboard,
          widgets: prev.currentDashboard.widgets.filter(w => w.id !== widgetId)
        } : null,
        isLoading: false
      }));

      return true;
    } catch (error) {
      console.error('Failed to remove widget:', error);
      setError(error instanceof WidgetApiError ? error.message : 'Failed to remove widget');
      setLoading(false);
      return false;
    }
  }, [state.currentDashboard, userId]);

  // Toggle customization mode
  const toggleCustomization = useCallback(() => {
    setState(prev => ({
      ...prev,
      isCustomizing: !prev.isCustomizing
    }));
  }, []);

  // Initialize on mount
  useEffect(() => {
    if (userId) {
      loadDashboards();
    }
  }, [userId, loadDashboards]);

  return {
    ...state,
    loadDashboards,
    loadDashboard,
    createDashboard,
    addWidget,
    updateWidget,
    moveWidget,
    removeWidget,
    toggleCustomization,
    clearError: () => setError(null)
  };
};
```

- [ ] **Step 4: Install React Grid Layout dependencies**

```bash
# Add to anibal-dashboard/package.json dependencies
npm install react-grid-layout react-resizable
npm install --save-dev @types/react-grid-layout
```

- [ ] **Step 5: Implement CustomizableGrid component**

```tsx
# anibal-dashboard/src/components/CustomizableGrid.tsx
import React, { useCallback, useMemo } from 'react';
import { Responsive, WidthProvider, Layout } from 'react-grid-layout';
import { Widget, WidgetPosition } from '../types/widget';
import { WidgetRenderer } from './WidgetRenderer';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import './CustomizableGrid.css';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface CustomizableGridProps {
  widgets: Widget[];
  isCustomizing: boolean;
  onLayoutChange?: (widgetId: string, newPosition: WidgetPosition) => void;
  onWidgetEdit?: (widget: Widget) => void;
  onWidgetDelete?: (widgetId: string) => void;
  className?: string;
}

export const CustomizableGrid: React.FC<CustomizableGridProps> = ({
  widgets,
  isCustomizing,
  onLayoutChange,
  onWidgetEdit,
  onWidgetDelete,
  className = ''
}) => {
  // Convert widgets to grid layout format
  const layouts = useMemo(() => {
    const layout: Layout[] = widgets.map(widget => ({
      i: widget.id,
      x: widget.position.x,
      y: widget.position.y,
      w: widget.position.width,
      h: widget.position.height,
      minW: 1,
      minH: 1,
      maxW: 12,
      maxH: 8,
      isDraggable: isCustomizing,
      isResizable: isCustomizing,
      static: !isCustomizing
    }));

    return {
      lg: layout,
      md: layout,
      sm: layout.map(item => ({ ...item, w: Math.min(item.w, 6) })),
      xs: layout.map(item => ({ ...item, w: 4, x: 0 })),
      xxs: layout.map(item => ({ ...item, w: 4, x: 0 }))
    };
  }, [widgets, isCustomizing]);

  // Handle layout changes
  const handleLayoutChange = useCallback((layout: Layout[]) => {
    if (!isCustomizing || !onLayoutChange) return;

    layout.forEach(item => {
      const widget = widgets.find(w => w.id === item.i);
      if (!widget) return;

      const newPosition: WidgetPosition = {
        x: item.x,
        y: item.y,
        width: item.w,
        height: item.h
      };

      // Only call onChange if position actually changed
      const currentPos = widget.position;
      if (
        currentPos.x !== newPosition.x ||
        currentPos.y !== newPosition.y ||
        currentPos.width !== newPosition.width ||
        currentPos.height !== newPosition.height
      ) {
        onLayoutChange(widget.id, newPosition);
      }
    });
  }, [widgets, isCustomizing, onLayoutChange]);

  // Render individual widget
  const renderWidget = useCallback((widget: Widget) => (
    <div key={widget.id} className={`grid-widget ${isCustomizing ? 'customizing' : ''}`}>
      {isCustomizing && (
        <div className="widget-controls">
          <button
            className="widget-control-btn edit"
            onClick={() => onWidgetEdit?.(widget)}
            title="Edit Widget"
          >
            ✏️
          </button>
          <button
            className="widget-control-btn delete"
            onClick={() => onWidgetDelete?.(widget.id)}
            title="Delete Widget"
          >
            🗑️
          </button>
          <div className="drag-handle" title="Drag to move">
            ⋮⋮
          </div>
        </div>
      )}

      <div className="widget-content">
        <WidgetRenderer widget={widget} />
      </div>

      {isCustomizing && (
        <div className="widget-resize-indicator">
          <div className="resize-handle" />
        </div>
      )}
    </div>
  ), [isCustomizing, onWidgetEdit, onWidgetDelete]);

  return (
    <div className={`customizable-grid ${className}`}>
      <ResponsiveGridLayout
        className="layout"
        layouts={layouts}
        breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
        cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
        rowHeight={60}
        onLayoutChange={handleLayoutChange}
        isDraggable={isCustomizing}
        isResizable={isCustomizing}
        compactType="vertical"
        preventCollision={false}
        useCSSTransforms={true}
        draggableHandle=".drag-handle"
        resizeHandles={['se']}
      >
        {widgets.filter(w => w.is_visible).map(renderWidget)}
      </ResponsiveGridLayout>

      {isCustomizing && widgets.length === 0 && (
        <div className="empty-grid-message">
          <h3>Your dashboard is empty</h3>
          <p>Add widgets to get started customizing your dashboard</p>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 6: Implement Widget Customizer component**

```tsx
# anibal-dashboard/src/components/WidgetCustomizer.tsx
import React, { useState, useCallback, useEffect } from 'react';
import { Widget, WidgetTemplate, WidgetType, ChartType, WidgetPosition } from '../types/widget';
import { widgetApi } from '../services/widgetApi';
import './WidgetCustomizer.css';

interface WidgetCustomizerProps {
  isOpen: boolean;
  editingWidget?: Widget | null;
  onClose: () => void;
  onSave: (widget: Omit<Widget, 'id' | 'created_at' | 'updated_at'> | Widget) => void;
  availablePosition?: WidgetPosition;
}

export const WidgetCustomizer: React.FC<WidgetCustomizerProps> = ({
  isOpen,
  editingWidget,
  onClose,
  onSave,
  availablePosition
}) => {
  const [templates, setTemplates] = useState<WidgetTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [widgetConfig, setWidgetConfig] = useState<Partial<Widget>>({
    type: WidgetType.CHART,
    title: '',
    config: {
      endpoint: '/warnings',
      refresh_interval: 300,
      chart_type: ChartType.BAR,
      filters: {},
      display_options: {},
      color_scheme: 'default',
      show_legend: true,
      show_grid: true,
      animation: true
    },
    position: availablePosition || { x: 0, y: 0, width: 6, height: 4 },
    is_visible: true
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Load templates on mount
  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const templateData = await widgetApi.getWidgetTemplates();
        setTemplates(templateData);
      } catch (error) {
        console.error('Failed to load templates:', error);
      }
    };

    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen]);

  // Initialize widget config when editing or creating
  useEffect(() => {
    if (editingWidget) {
      setWidgetConfig(editingWidget);
      setSelectedTemplate('');
    } else {
      setWidgetConfig({
        type: WidgetType.CHART,
        title: '',
        config: {
          endpoint: '/warnings',
          refresh_interval: 300,
          chart_type: ChartType.BAR,
          filters: {},
          display_options: {},
          color_scheme: 'default',
          show_legend: true,
          show_grid: true,
          animation: true
        },
        position: availablePosition || { x: 0, y: 0, width: 6, height: 4 },
        is_visible: true
      });
      setSelectedTemplate('');
    }
  }, [editingWidget, availablePosition]);

  // Handle template selection
  const handleTemplateSelect = useCallback(async (templateId: string) => {
    if (!templateId) return;

    try {
      setIsLoading(true);
      const widget = await widgetApi.createWidgetFromTemplate(
        templateId,
        availablePosition || { x: 0, y: 0, width: 6, height: 4 }
      );

      setWidgetConfig({
        type: widget.type,
        title: widget.title,
        config: widget.config,
        position: widget.position,
        is_visible: widget.is_visible
      });
      setSelectedTemplate(templateId);
    } catch (error) {
      setError('Failed to load template');
      console.error('Failed to load template:', error);
    } finally {
      setIsLoading(false);
    }
  }, [availablePosition]);

  // Handle form changes
  const handleChange = useCallback((field: string, value: any) => {
    setWidgetConfig(prev => {
      if (field.includes('.')) {
        const [parent, child] = field.split('.');
        return {
          ...prev,
          [parent]: {
            ...(prev as any)[parent],
            [child]: value
          }
        };
      }
      return {
        ...prev,
        [field]: value
      };
    });
  }, []);

  // Handle save
  const handleSave = useCallback(async () => {
    if (!widgetConfig.title?.trim()) {
      setError('Widget title is required');
      return;
    }

    if (!widgetConfig.config?.endpoint?.trim()) {
      setError('Widget endpoint is required');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      onSave(widgetConfig as any);
      onClose();
    } catch (error) {
      setError('Failed to save widget');
      console.error('Failed to save widget:', error);
    } finally {
      setIsLoading(false);
    }
  }, [widgetConfig, onSave, onClose]);

  if (!isOpen) return null;

  return (
    <div className="widget-customizer-overlay">
      <div className="widget-customizer">
        <div className="customizer-header">
          <h2>{editingWidget ? 'Edit Widget' : 'Add Widget'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="customizer-content">
          {error && <div className="error-message">{error}</div>}

          {!editingWidget && (
            <div className="section">
              <h3>Quick Start</h3>
              <div className="templates-grid">
                {templates.map(template => (
                  <button
                    key={template.id}
                    className={`template-btn ${selectedTemplate === template.id ? 'selected' : ''}`}
                    onClick={() => handleTemplateSelect(template.id)}
                    disabled={isLoading}
                  >
                    <div className="template-icon">📊</div>
                    <div className="template-name">{template.name}</div>
                    <div className="template-category">{template.category}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="section">
            <h3>Basic Settings</h3>
            <div className="form-group">
              <label>Title</label>
              <input
                type="text"
                value={widgetConfig.title || ''}
                onChange={e => handleChange('title', e.target.value)}
                placeholder="Enter widget title"
              />
            </div>

            <div className="form-group">
              <label>Type</label>
              <select
                value={widgetConfig.type || WidgetType.CHART}
                onChange={e => handleChange('type', e.target.value as WidgetType)}
              >
                <option value={WidgetType.CHART}>Chart</option>
                <option value={WidgetType.METRIC}>Metric</option>
                <option value={WidgetType.TABLE}>Table</option>
                <option value={WidgetType.ALERT}>Alert</option>
                <option value={WidgetType.TEXT}>Text</option>
              </select>
            </div>
          </div>

          <div className="section">
            <h3>Data Configuration</h3>
            <div className="form-group">
              <label>API Endpoint</label>
              <select
                value={widgetConfig.config?.endpoint || '/warnings'}
                onChange={e => handleChange('config.endpoint', e.target.value)}
              >
                <option value="/warnings">Warnings & Alerts</option>
                <option value="/kpis">KPI Summary</option>
                <option value="/squad/balance">Squad Balance</option>
                <option value="/analytics/funnel">Funnel Analysis</option>
                <option value="/health">System Health</option>
              </select>
            </div>

            <div className="form-group">
              <label>Refresh Interval (seconds)</label>
              <input
                type="number"
                value={widgetConfig.config?.refresh_interval || 300}
                onChange={e => handleChange('config.refresh_interval', parseInt(e.target.value))}
                min="30"
                max="3600"
              />
            </div>

            {widgetConfig.type === WidgetType.CHART && (
              <div className="form-group">
                <label>Chart Type</label>
                <select
                  value={widgetConfig.config?.chart_type || ChartType.BAR}
                  onChange={e => handleChange('config.chart_type', e.target.value as ChartType)}
                >
                  <option value={ChartType.BAR}>Bar Chart</option>
                  <option value={ChartType.LINE}>Line Chart</option>
                  <option value={ChartType.PIE}>Pie Chart</option>
                  <option value={ChartType.DOUGHNUT}>Doughnut Chart</option>
                  <option value={ChartType.AREA}>Area Chart</option>
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="customizer-footer">
          <button className="btn-secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Saving...' : editingWidget ? 'Update Widget' : 'Add Widget'}
          </button>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 7: Run frontend tests**

Run: `cd anibal-dashboard && npm test -- --run`
Expected: PASS

- [ ] **Step 8: Commit frontend components**

```bash
git add anibal-dashboard/src/components/ anibal-dashboard/src/services/ anibal-dashboard/src/hooks/ anibal-dashboard/src/types/
git commit -m "feat: implement React widget customization components

- Add WidgetCustomizer with template selection and configuration
- Implement CustomizableGrid with drag-and-drop layout management
- Add widgetApi service for backend communication
- Create useCustomization hook for state management
- Include comprehensive TypeScript types for widget system"
```

---

## Chunk 5: Final Integration and Backend Endpoints

### Task 5: Complete Integration with Main Application

**Files:**
- Modify: `pipedrive-server/main.py`
- Modify: `anibal-dashboard/src/App.tsx`
- Update: `pipedrive-server/requirements.txt`
- Create: `scripts/setup_redis_cache.sh`

- [ ] **Step 1: Add backend endpoints to main.py**

```python
# Add to pipedrive-server/main.py

from widgets.widget_manager import WidgetManager
from widgets.widget_models import Widget, Dashboard, WidgetPosition, WIDGET_TEMPLATES
from caching.cache_manager import CacheManager
from caching.redis_cache import RedisCache
from logging.mcp_logger import MCPLogger
from logging.error_aggregator import ErrorAggregatorMiddleware

# Initialize enhanced systems
if CACHE_CONFIG["redis"]["enabled"]:
    redis_cache = RedisCache(
        host=CACHE_CONFIG["redis"]["host"],
        port=CACHE_CONFIG["redis"]["port"],
        db=CACHE_CONFIG["redis"]["db"]
    )
    cache_manager = CacheManager(redis_cache=redis_cache)
else:
    cache_manager = CacheManager()

# Initialize widget manager
widget_manager = WidgetManager(cache_manager=cache_manager)

# Initialize MCP logger
if MCP_ENABLED:
    try:
        mcp_client = MCPClient()  # Your existing MCP client
        mcp_logger = MCPLogger(mcp_client=mcp_client)
        app.add_middleware(ErrorAggregatorMiddleware, mcp_logger=mcp_logger)
        logger.info("MCP error logging enabled")
    except Exception as e:
        logger.error(f"Failed to initialize MCP logging: {e}")
        mcp_logger = MCPLogger()  # Fallback without MCP
else:
    mcp_logger = MCPLogger()

# Widget Management Endpoints
@app.get("/api/dashboards")
async def get_user_dashboards(user_id: str):
    """Get all dashboards for a user."""
    try:
        dashboards = widget_manager.get_user_dashboards(user_id)
        return dashboards
    except Exception as e:
        mcp_logger.log_error(f"Failed to get dashboards for user {user_id}",
                           {"user_id": user_id, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to load dashboards")

@app.get("/api/dashboards/{dashboard_id}")
async def get_dashboard(dashboard_id: str, user_id: str = None):
    """Get specific dashboard."""
    try:
        dashboard = widget_manager.get_dashboard(dashboard_id, user_id)
        if not dashboard:
            raise HTTPException(status_code=404, detail="Dashboard not found")
        return dashboard
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to get dashboard {dashboard_id}",
                           {"dashboard_id": dashboard_id, "user_id": user_id, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to load dashboard")

@app.post("/api/dashboards")
async def create_dashboard(request: dict):
    """Create new dashboard."""
    try:
        user_id = request.get("user_id")
        name = request.get("name", "My Dashboard")

        if not user_id:
            raise HTTPException(status_code=400, detail="user_id is required")

        dashboard = widget_manager.create_dashboard(user_id, name)
        return dashboard
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to create dashboard",
                           {"user_id": request.get("user_id"), "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to create dashboard")

@app.put("/api/dashboards/{dashboard_id}")
async def update_dashboard(dashboard_id: str, dashboard_data: dict):
    """Update dashboard."""
    try:
        # Convert dict to Dashboard object
        dashboard = Dashboard(**dashboard_data)
        if dashboard.id != dashboard_id:
            raise HTTPException(status_code=400, detail="Dashboard ID mismatch")

        success = widget_manager.update_dashboard(dashboard)
        if not success:
            raise HTTPException(status_code=404, detail="Dashboard not found or access denied")

        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to update dashboard {dashboard_id}",
                           {"dashboard_id": dashboard_id, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to update dashboard")

@app.post("/api/dashboards/{dashboard_id}/widgets")
async def add_widget(dashboard_id: str, request: dict):
    """Add widget to dashboard."""
    try:
        user_id = request.get("user_id")
        widget_data = request.get("widget")

        if not user_id or not widget_data:
            raise HTTPException(status_code=400, detail="user_id and widget are required")

        widget = Widget(**widget_data)
        success = widget_manager.add_widget(dashboard_id, user_id, widget)

        if not success:
            raise HTTPException(status_code=400, detail="Failed to add widget - position conflict or dashboard not found")

        return widget
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to add widget to dashboard {dashboard_id}",
                           {"dashboard_id": dashboard_id, "user_id": request.get("user_id"), "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to add widget")

@app.put("/api/dashboards/{dashboard_id}/widgets/{widget_id}/move")
async def move_widget(dashboard_id: str, widget_id: str, request: dict):
    """Move widget to new position."""
    try:
        user_id = request.get("user_id")
        position_data = request.get("position")

        if not user_id or not position_data:
            raise HTTPException(status_code=400, detail="user_id and position are required")

        position = WidgetPosition(**position_data)
        success = widget_manager.move_widget(dashboard_id, user_id, widget_id, position)

        if not success:
            raise HTTPException(status_code=400, detail="Failed to move widget - position conflict or widget not found")

        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to move widget {widget_id}",
                           {"dashboard_id": dashboard_id, "widget_id": widget_id, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to move widget")

@app.delete("/api/dashboards/{dashboard_id}/widgets/{widget_id}")
async def remove_widget(dashboard_id: str, widget_id: str, user_id: str):
    """Remove widget from dashboard."""
    try:
        success = widget_manager.remove_widget(dashboard_id, user_id, widget_id)
        if not success:
            raise HTTPException(status_code=404, detail="Widget or dashboard not found")

        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to remove widget {widget_id}",
                           {"dashboard_id": dashboard_id, "widget_id": widget_id, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to remove widget")

# Widget Template Endpoints
@app.get("/api/widget-templates")
async def get_widget_templates(category: str = None):
    """Get available widget templates."""
    try:
        templates = widget_manager.get_widget_templates(category)
        return templates
    except Exception as e:
        mcp_logger.log_error(f"Failed to get widget templates",
                           {"category": category, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to load templates")

@app.post("/api/widget-templates/{template_id}/create")
async def create_widget_from_template(template_id: str, request: dict):
    """Create widget from template."""
    try:
        position_data = request.get("position")
        customizations = request.get("customizations", {})

        if not position_data:
            raise HTTPException(status_code=400, detail="position is required")

        position = WidgetPosition(**position_data)
        widget = widget_manager.create_widget_from_template(template_id, position, customizations)
        return widget
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        mcp_logger.log_error(f"Failed to create widget from template {template_id}",
                           {"template_id": template_id, "error_type": type(e).__name__},
                           "widget_api")
        raise HTTPException(status_code=500, detail="Failed to create widget from template")

# Enhanced Cache Management Endpoints
@app.get("/admin/cache/stats")
async def get_cache_stats():
    """Get comprehensive cache statistics."""
    try:
        return cache_manager.get_stats()
    except Exception as e:
        mcp_logger.log_error(f"Failed to get cache stats",
                           {"error_type": type(e).__name__},
                           "cache_admin")
        raise HTTPException(status_code=500, detail="Failed to get cache statistics")

@app.post("/admin/cache/invalidate")
async def invalidate_cache(request: dict):
    """Invalidate cache by key or pattern."""
    try:
        key = request.get("key")
        pattern = request.get("pattern")

        if key:
            cache_manager.invalidate(key)
            return {"message": f"Cache key '{key}' invalidated"}
        elif pattern:
            count = cache_manager.invalidate_pattern(pattern)
            return {"message": f"Invalidated {count} keys matching pattern '{pattern}'"}
        else:
            raise HTTPException(status_code=400, detail="Either 'key' or 'pattern' is required")
    except HTTPException:
        raise
    except Exception as e:
        mcp_logger.log_error(f"Failed to invalidate cache",
                           {"key": request.get("key"), "pattern": request.get("pattern"), "error_type": type(e).__name__},
                           "cache_admin")
        raise HTTPException(status_code=500, detail="Failed to invalidate cache")
```

- [ ] **Step 2: Update requirements.txt**

```txt
# Add to pipedrive-server/requirements.txt
redis==5.0.1
hiredis==2.2.3
```

- [ ] **Step 3: Create Redis setup script**

```bash
# scripts/setup_redis_cache.sh
#!/bin/bash
set -e

echo "🚀 Setting up Redis cache for Pipedrive Dashboard..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is required but not installed"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is required but not installed"
    exit 1
fi

# Start Redis container
echo "📦 Starting Redis container..."
docker-compose -f docker-compose.redis.yml up -d

# Wait for Redis to be ready
echo "⏳ Waiting for Redis to be ready..."
for i in {1..30}; do
    if docker exec pipedrive_redis redis-cli ping | grep -q PONG; then
        echo "✅ Redis is ready!"
        break
    fi
    sleep 1
    if [ $i -eq 30 ]; then
        echo "❌ Redis failed to start within 30 seconds"
        exit 1
    fi
done

# Test Redis connection
echo "🔍 Testing Redis connection..."
docker exec pipedrive_redis redis-cli set test_key "Hello Redis"
RESULT=$(docker exec pipedrive_redis redis-cli get test_key)
if [ "$RESULT" = "Hello Redis" ]; then
    echo "✅ Redis connection test successful"
    docker exec pipedrive_redis redis-cli del test_key
else
    echo "❌ Redis connection test failed"
    exit 1
fi

# Update environment variables
ENV_FILE="/home/luiz/pipedrive-server/.env"
if [ -f "$ENV_FILE" ]; then
    echo "📝 Updating environment variables..."

    # Add Redis configuration if not exists
    if ! grep -q "REDIS_ENABLED" "$ENV_FILE"; then
        echo "" >> "$ENV_FILE"
        echo "# Redis Cache Configuration" >> "$ENV_FILE"
        echo "REDIS_ENABLED=true" >> "$ENV_FILE"
        echo "REDIS_HOST=localhost" >> "$ENV_FILE"
        echo "REDIS_PORT=6379" >> "$ENV_FILE"
        echo "REDIS_DB=0" >> "$ENV_FILE"
    else
        # Update existing Redis configuration
        sed -i 's/REDIS_ENABLED=.*/REDIS_ENABLED=true/' "$ENV_FILE"
    fi

    echo "✅ Environment variables updated"
else
    echo "⚠️ .env file not found at $ENV_FILE"
    echo "Please create it with Redis configuration:"
    echo "REDIS_ENABLED=true"
    echo "REDIS_HOST=localhost"
    echo "REDIS_PORT=6379"
    echo "REDIS_DB=0"
fi

# Install Python Redis dependencies
echo "📦 Installing Python Redis dependencies..."
cd /home/luiz/pipedrive-server
source venv/bin/activate
pip install redis==5.0.1 hiredis==2.2.3

echo ""
echo "🎉 Redis cache setup completed successfully!"
echo ""
echo "📊 Cache Status:"
docker exec pipedrive_redis redis-cli info memory | grep used_memory_human
echo ""
echo "🔧 Management Commands:"
echo "  Start Redis:    docker-compose -f docker-compose.redis.yml up -d"
echo "  Stop Redis:     docker-compose -f docker-compose.redis.yml down"
echo "  Redis CLI:      docker exec -it pipedrive_redis redis-cli"
echo "  View Logs:      docker logs -f pipedrive_redis"
echo ""
echo "⚡ Redis is now ready for multi-layer caching!"
```

- [ ] **Step 4: Integrate with React App.tsx**

```tsx
# Modify anibal-dashboard/src/App.tsx
import React, { useState } from 'react';
import { CustomizableGrid } from './components/CustomizableGrid';
import { WidgetCustomizer } from './components/WidgetCustomizer';
import { useCustomization } from './hooks/useCustomization';
import { Widget, WidgetPosition } from './types/widget';
import './App.css';

const App: React.FC = () => {
  const userId = "current-user"; // In real app, get from auth context
  const {
    dashboards,
    currentDashboard,
    isLoading,
    error,
    isCustomizing,
    addWidget,
    updateWidget,
    moveWidget,
    removeWidget,
    toggleCustomization,
    createDashboard,
    loadDashboard,
    clearError
  } = useCustomization(userId);

  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [editingWidget, setEditingWidget] = useState<Widget | null>(null);

  const handleAddWidget = () => {
    setEditingWidget(null);
    setCustomizerOpen(true);
  };

  const handleEditWidget = (widget: Widget) => {
    setEditingWidget(widget);
    setCustomizerOpen(true);
  };

  const handleDeleteWidget = async (widgetId: string) => {
    if (window.confirm('Are you sure you want to delete this widget?')) {
      await removeWidget(widgetId);
    }
  };

  const handleSaveWidget = async (widget: Omit<Widget, 'id' | 'created_at' | 'updated_at'> | Widget) => {
    if ('id' in widget) {
      // Update existing widget
      await updateWidget(widget.id, widget);
    } else {
      // Add new widget
      await addWidget(widget);
    }
  };

  const handleLayoutChange = async (widgetId: string, newPosition: WidgetPosition) => {
    await moveWidget(widgetId, newPosition);
  };

  const getNextAvailablePosition = (): WidgetPosition => {
    if (!currentDashboard || currentDashboard.widgets.length === 0) {
      return { x: 0, y: 0, width: 6, height: 4 };
    }

    const bounds = currentDashboard.widgets.reduce(
      (max, widget) => ({
        x: Math.max(max.x, widget.position.x + widget.position.width),
        y: Math.max(max.y, widget.position.y + widget.position.height)
      }),
      { x: 0, y: 0 }
    );

    // Try to place widget in next available position
    if (bounds.x + 6 <= 12) {
      return { x: bounds.x, y: 0, width: 6, height: 4 };
    } else {
      return { x: 0, y: bounds.y, width: 6, height: 4 };
    }
  };

  if (isLoading && !currentDashboard) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>📊 Pipedrive Analytics Dashboard</h1>

          <div className="header-controls">
            {/* Dashboard Selector */}
            <select
              value={currentDashboard?.id || ''}
              onChange={(e) => loadDashboard(e.target.value)}
              className="dashboard-selector"
              disabled={isLoading}
            >
              <option value="">Select Dashboard</option>
              {dashboards.map(dashboard => (
                <option key={dashboard.id} value={dashboard.id}>
                  {dashboard.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => createDashboard('New Dashboard')}
              className="btn-secondary"
              disabled={isLoading}
            >
              ➕ New Dashboard
            </button>

            <button
              onClick={toggleCustomization}
              className={`btn-primary ${isCustomizing ? 'active' : ''}`}
              disabled={isLoading}
            >
              {isCustomizing ? '✅ Done Customizing' : '⚙️ Customize'}
            </button>
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button onClick={clearError}>✕</button>
          </div>
        )}

        {isCustomizing && (
          <div className="customization-toolbar">
            <button
              onClick={handleAddWidget}
              className="btn-success"
              disabled={isLoading}
            >
              ➕ Add Widget
            </button>

            <div className="toolbar-info">
              <span>💡 Drag widgets to move them, resize from bottom-right corner</span>
            </div>
          </div>
        )}
      </header>

      <main className="app-main">
        {currentDashboard ? (
          <CustomizableGrid
            widgets={currentDashboard.widgets}
            isCustomizing={isCustomizing}
            onLayoutChange={handleLayoutChange}
            onWidgetEdit={handleEditWidget}
            onWidgetDelete={handleDeleteWidget}
            className="main-grid"
          />
        ) : (
          <div className="empty-dashboard">
            <h2>No Dashboard Selected</h2>
            <p>Create a new dashboard or select an existing one to get started.</p>
            <button
              onClick={() => createDashboard('My First Dashboard')}
              className="btn-primary"
            >
              🚀 Create Your First Dashboard
            </button>
          </div>
        )}
      </main>

      <WidgetCustomizer
        isOpen={customizerOpen}
        editingWidget={editingWidget}
        onClose={() => setCustomizerOpen(false)}
        onSave={handleSaveWidget}
        availablePosition={getNextAvailablePosition()}
      />

      {isLoading && currentDashboard && (
        <div className="loading-overlay">
          <div className="loading-spinner">Updating dashboard...</div>
        </div>
      )}
    </div>
  );
};

export default App;
```

- [ ] **Step 5: Make Redis setup script executable**

```bash
chmod +x scripts/setup_redis_cache.sh
```

- [ ] **Step 6: Run Redis setup**

Run: `bash scripts/setup_redis_cache.sh`
Expected: Redis container started and configured

- [ ] **Step 7: Test complete integration**

```bash
# Backend test
cd pipedrive-server
source venv/bin/activate
python -m pytest tests/test_widget* tests/test_*cache* tests/test_*logger* -v

# Frontend test
cd ../anibal-dashboard
npm test -- --run

# Integration test
curl -X GET "http://localhost:5051/api/widget-templates"
curl -X GET "http://localhost:5051/admin/cache/stats"
```

Expected: All tests PASS, APIs respond correctly

- [ ] **Step 8: Final commit**

```bash
git add .
git commit -m "feat: complete dashboard enhancement integration

- Add comprehensive widget management API endpoints
- Integrate Redis multi-layer caching with TTL strategies
- Add MCP-powered error logging with pattern detection
- Complete React dashboard with drag-and-drop customization
- Include Redis setup automation and environment configuration
- Add cache management admin endpoints and monitoring
- Full integration testing and error handling"
```

---

**Plan complete and saved to `docs/superpowers/plans/2026-03-12-dashboard-enhancements.md`. Ready to execute with subagent-driven development.**
