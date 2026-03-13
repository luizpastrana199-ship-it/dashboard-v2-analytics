# Playwright E2E Testing Setup Design

**Project:** anibal-dashboard React App
**Date:** 2026-03-12
**Objective:** Implement robust E2E testing system for critical navigation flows

## 1. Project Context

The anibal-dashboard is a React-based analytics dashboard that displays:
- Pipeline analytics and alerts from Pipedrive data
- Interactive charts and summary cards
- Alert management system with filtering capabilities

**Current Architecture:**
- **React Frontend:** `localhost:3000` (development)
- **FastAPI Backend:** `localhost:5050` (pipedrive-server)
- **Proxy Cache:** `localhost:5051` (optimized proxy with cache system)
- **Production:** VPS system with sub-second response times

**Testing Strategy:** Focus on critical navigation flows using real API data for maximum integration confidence.

## 2. Architecture Overview

### 2.1 File Structure
```
anibal-dashboard/
├── tests/
│   ├── e2e/
│   │   ├── pages/           # Page Object Models
│   │   │   ├── dashboard.page.ts
│   │   │   ├── alertas.page.ts
│   │   │   └── base.page.ts
│   │   ├── fixtures/        # Test utilities and fixtures
│   │   │   └── test-base.ts
│   │   └── specs/           # Test specifications
│   │       ├── navigation.spec.ts
│   │       └── data-loading.spec.ts
│   ├── playwright.config.ts
│   └── .env.test
├── package.json (updated with test scripts)
└── README-testing.md
```

### 2.2 Design Principles
- **Environment Flexibility:** Support both direct React+FastAPI and optimized Proxy configurations
- **Real Data Testing:** Test against live API endpoints for true integration validation
- **Intelligent Waiting:** Wait strategies that ensure data loading completion, not just DOM presence
- **Page Object Pattern:** Encapsulate page interactions for maintainability
- **Multi-browser Support:** Test across Chrome, Firefox, and Safari

## 3. Technical Components

### 3.1 Base Page Class
Provides foundational functionality for all page objects:
- API response monitoring (`waitForApiResponse`)
- Smart data loading waits (`waitForDataLoaded`)
- Combined navigation + data waiting (`navigateAndWaitForData`)

Key features:
- Configurable timeouts for different scenarios
- Network idle state detection
- Error handling for flaky network conditions

### 3.2 Page Object Models

**DashboardPage:**
- Encapsulates main dashboard interactions
- Manages summary cards, charts, and navigation
- Provides intelligent waiting for multiple concurrent API calls
- Handles navigation to other sections

**AlertasPage:**
- Manages alerts table and filtering interactions
- Provides table data validation methods
- Handles dynamic content loading

**Design rationale:** Page Objects isolate UI changes from test logic and provide reusable methods for common interactions.

### 3.3 Configuration System

**Environment Variables:**
- `DASHBOARD_URL`: Frontend URL (default: http://localhost:3000)
- `API_URL`: Backend API URL (default: http://localhost:5050)
- `PROXY_URL`: Proxy cache URL (default: http://localhost:5051)

**Flexible Configuration:**
```typescript
// Development mode: React + FastAPI direct
DASHBOARD_URL=http://localhost:3000
API_URL=http://localhost:5050

// Optimized mode: Use proxy cache system
DASHBOARD_URL=http://localhost:5051
```

This allows seamless switching between development debugging and production-like testing.

## 4. Test Coverage Strategy

### 4.1 Critical Flow: Dashboard Loading
**Test:** `deve carregar dashboard principal com dados`

**Steps:**
1. Navigate to dashboard root
2. Verify core UI components render (summary cards, charts)
3. Wait for API calls to complete (`/api/summary`, `/api/warnings`)
4. Validate data presence (non-empty cards and charts)

**Success Criteria:**
- All summary cards visible and populated
- Charts render with data
- API responses complete within timeout
- No JavaScript errors in console

### 4.2 Critical Flow: Dashboard → Alertas Navigation
**Test:** `deve navegar Dashboard → Alertas com sucesso`

**Steps:**
1. Start on dashboard page
2. Click navigation menu → Alertas
3. Wait for URL change and alertas API response
4. Verify alerts table loads with data
5. Validate table has rows (non-empty dataset)

**Success Criteria:**
- URL correctly changes to `/alertas`
- Alerts table renders
- API call `/api/alertas` completes successfully
- Table contains data rows (count > 0)

### 4.3 Data Validation Strategy
Rather than testing specific data values (which change), tests focus on:
- **Structure validation:** Expected components exist
- **Data presence:** Elements contain data (not empty)
- **API integration:** Backend responses complete successfully
- **UI state:** Loading states resolve to data states

## 5. Browser and Environment Support

### 5.1 Multi-browser Testing
- **Chromium:** Primary development browser
- **Firefox:** Cross-platform compatibility
- **WebKit/Safari:** macOS user coverage

### 5.2 CI/CD Integration
- Headless mode for automated runs
- Screenshot capture on failures
- Video recording for debugging
- Configurable timeout values for different environments

## 6. Scripts and Development Workflow

### 6.1 NPM Scripts
```json
{
  "test:e2e": "playwright test",
  "test:e2e:dev": "DASHBOARD_URL=http://localhost:3000 playwright test",
  "test:e2e:proxy": "DASHBOARD_URL=http://localhost:5051 playwright test",
  "test:e2e:headed": "playwright test --headed",
  "test:e2e:debug": "playwright test --debug"
}
```

### 6.2 Development Workflow
1. **Local Development:** Use `test:e2e:dev` for React + FastAPI testing
2. **Integration Testing:** Use `test:e2e:proxy` for optimized cache system testing
3. **Debugging:** Use `test:e2e:headed` or `test:e2e:debug` for visual debugging
4. **CI Pipeline:** Standard `test:e2e` with automatic environment detection

## 7. Error Handling and Resilience

### 7.1 Timeout Strategy
- **Page loads:** 30 seconds (generous for API data loading)
- **Element waits:** 10 seconds (UI component rendering)
- **API responses:** 15 seconds (backend processing time)
- **Network idle:** 5 seconds (ensure all resources loaded)

### 7.2 Failure Recovery
- **Screenshots:** Captured automatically on test failures
- **Videos:** Recorded for failed test sessions
- **Retry logic:** Built into Page Object wait methods
- **Detailed logging:** API request/response monitoring

## 8. Future Extensibility

### 8.1 Prepared for Growth
The architecture supports easy addition of:
- **More page objects** (following established patterns)
- **Additional test types** (performance, accessibility, visual regression)
- **Enhanced data validation** (specific business rule testing)
- **Docker integration** (containerized test environments)

### 8.2 Integration Points
- **CI/CD pipelines:** GitHub Actions ready configuration
- **Reporting systems:** HTML reports and test result publishing
- **Monitoring integration:** Test metrics and failure alerting

## 9. Implementation Dependencies

### 9.1 Required Package Updates
```json
{
  "devDependencies": {
    "@playwright/test": "^1.48.0",
    "dotenv": "^16.4.5"
  }
}
```

### 9.2 System Requirements
- **Node.js:** Existing v22.22.0 (compatible)
- **Browser binaries:** Installed via `playwright install`
- **Running services:** Either React+FastAPI or Proxy system active during tests

## 10. Success Metrics

### 10.1 Test Reliability
- **Target:** 95%+ test pass rate on clean runs
- **Flakiness:** <5% false failure rate due to timing issues
- **Speed:** Complete test suite under 2 minutes

### 10.2 Coverage Goals
- **Critical paths:** 100% coverage of main navigation flows
- **Data flows:** API integration validation for core endpoints
- **Cross-browser:** Verified functionality across all supported browsers

## 11. Maintenance Strategy

### 11.1 Test Maintenance
- **Page Object updates:** When UI components change, update corresponding page objects
- **API changes:** Update wait patterns if endpoints change
- **Configuration updates:** Adjust environment variables if deployment URLs change

### 11.2 Monitoring
- **Regular execution:** Tests should run on every deployment
- **Failure analysis:** Failed tests require investigation within 24 hours
- **Performance tracking:** Monitor test execution time trends

---

**Design Status:** Ready for implementation
**Next Steps:** Create detailed implementation plan with step-by-step tasks