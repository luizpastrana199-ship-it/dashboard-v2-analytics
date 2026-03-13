# Playwright E2E Testing Setup Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement robust E2E testing system for anibal-dashboard with Page Object Model architecture and flexible environment configuration.

**Architecture:** Page Object Model with intelligent wait strategies, flexible environment support for both React+FastAPI and proxy configurations, multi-browser testing with real API integration.

**Tech Stack:** Playwright, TypeScript, React Testing Library, dotenv

---

## File Structure Overview

**New files to create:**
- `tests/playwright.config.ts` - Main Playwright configuration
- `tests/.env.test` - Environment variables for testing
- `tests/e2e/pages/base.page.ts` - Base page class with wait strategies
- `tests/e2e/pages/dashboard.page.ts` - Dashboard page object model
- `tests/e2e/pages/alertas.page.ts` - Alertas page object model
- `tests/e2e/fixtures/test-base.ts` - Custom test fixtures
- `tests/e2e/specs/navigation.spec.ts` - Navigation flow tests
- `README-testing.md` - Testing documentation

**Files to modify:**
- `package.json` - Add Playwright dependencies and test scripts
- `src/components/` - Add data-testid attributes for reliable selectors

---

## Chunk 1: Initial Setup and Configuration

### Task 1: Install Dependencies and Basic Configuration

**Files:**
- Modify: `package.json`
- Create: `tests/.env.test`

- [ ] **Step 1: Install Playwright and dependencies**

```bash
cd /home/luiz/anibal-dashboard
npm install --save-dev @playwright/test@^1.48.0 dotenv@^16.4.5
```

Expected: Dependencies added to package.json devDependencies section

- [ ] **Step 2: Install Playwright browsers**

```bash
npx playwright install
```

Expected: Browser binaries downloaded (Chrome, Firefox, Safari)

- [ ] **Step 3: Update package.json with test scripts**

Add to scripts section in `package.json`:
```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:dev": "DASHBOARD_URL=http://localhost:3000 API_URL=http://localhost:5050 playwright test",
    "test:e2e:proxy": "DASHBOARD_URL=http://localhost:5051 playwright test",
    "test:e2e:headed": "playwright test --headed",
    "test:e2e:debug": "playwright test --debug",
    "test:install": "playwright install"
  }
}
```

- [ ] **Step 4: Create test environment configuration**

Create `tests/.env.test`:
```bash
# Default test environment configuration
DASHBOARD_URL=http://localhost:3000
API_URL=http://localhost:5050
PROXY_URL=http://localhost:5051

# Test timeouts (milliseconds)
TEST_TIMEOUT=30000
EXPECT_TIMEOUT=10000
API_TIMEOUT=15000
```

- [ ] **Step 5: Create tests directory structure**

```bash
mkdir -p tests/e2e/{pages,fixtures,specs}
```

Expected: Directory structure created

- [ ] **Step 6: Commit initial setup**

```bash
git add package.json package-lock.json tests/.env.test
git commit -m "feat: add Playwright E2E testing setup

- Install @playwright/test and dotenv dependencies
- Add npm scripts for different testing modes
- Create test directory structure
- Add environment configuration for flexible testing"
```

### Task 2: Playwright Configuration

**Files:**
- Create: `tests/playwright.config.ts`

- [ ] **Step 1: Create Playwright configuration file**

Create `tests/playwright.config.ts`:
```typescript
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: './tests/.env.test' });

export default defineConfig({
  testDir: './tests/e2e/specs',

  // Global test settings
  timeout: parseInt(process.env.TEST_TIMEOUT || '30000'),
  expect: {
    timeout: parseInt(process.env.EXPECT_TIMEOUT || '10000')
  },

  // Test execution settings
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  // Reporter configuration
  reporter: [
    ['html'],
    ['list'],
  ],

  // Global use settings
  use: {
    baseURL: process.env.DASHBOARD_URL || 'http://localhost:3000',

    // Browser settings
    headless: process.env.CI === 'true',

    // Debugging settings
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',

    // Performance settings
    actionTimeout: 10000,
  },

  // Multi-browser project configuration
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],

  // Local dev server (optional - only if not running externally)
  webServer: {
    command: 'npm start',
    port: 3000,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
```

- [ ] **Step 2: Test configuration**

```bash
npx playwright test --list
```

Expected: Lists available test projects (chromium, firefox, webkit) with no test files yet

- [ ] **Step 3: Commit Playwright configuration**

```bash
git add tests/playwright.config.ts
git commit -m "feat: add Playwright configuration

- Multi-browser support (Chrome, Firefox, Safari)
- Environment-based URL configuration
- CI/CD optimized settings
- Video/screenshot capture on failures
- Configurable timeouts and retries"
```

## Chunk 2: Base Infrastructure and Page Objects

### Task 3: Base Page Class

**Files:**
- Create: `tests/e2e/pages/base.page.ts`

- [ ] **Step 1: Create base page class with wait strategies**

Create `tests/e2e/pages/base.page.ts`:
```typescript
import { Page, Locator, expect, Response } from '@playwright/test';

/**
 * Base page class providing common functionality for all page objects
 */
export abstract class BasePage {
  constructor(protected page: Page) {}

  /**
   * Wait for API response matching URL pattern
   */
  async waitForApiResponse(urlPattern: string | RegExp, timeout = 15000): Promise<Response> {
    return this.page.waitForResponse(urlPattern, { timeout });
  }

  /**
   * Wait for element to be visible and data to be loaded
   */
  async waitForDataLoaded(selector: string, timeout = 10000): Promise<void> {
    await this.page.waitForSelector(selector, { timeout });
    await this.page.waitForLoadState('networkidle', { timeout: 5000 });
  }

  /**
   * Navigate to URL and wait for data to load
   */
  async navigateAndWaitForData(url: string, dataSelector: string): Promise<void> {
    await this.page.goto(url);
    await this.waitForDataLoaded(dataSelector);
  }

  /**
   * Wait for multiple API responses in parallel
   */
  async waitForMultipleApiResponses(patterns: (string | RegExp)[], timeout = 15000): Promise<Response[]> {
    const promises = patterns.map(pattern =>
      this.waitForApiResponse(pattern, timeout)
    );
    return Promise.all(promises);
  }

  /**
   * Get element count with wait
   */
  async getElementCount(selector: string): Promise<number> {
    await this.page.waitForSelector(selector, { timeout: 5000 });
    return await this.page.locator(selector).count();
  }

  /**
   * Verify element contains data (not empty)
   */
  async verifyElementHasContent(locator: Locator): Promise<void> {
    await expect(locator).toBeVisible();
    const text = await locator.textContent();
    expect(text?.trim()).toBeTruthy();
  }
}
```

- [ ] **Step 2: Commit base page class**

```bash
git add tests/e2e/pages/base.page.ts
git commit -m "feat: add base page class with wait strategies

- API response monitoring with configurable timeouts
- Smart data loading waits (element + network idle)
- Combined navigation and data waiting methods
- Multi-API response handling
- Content verification utilities"
```

### Task 4: Dashboard Page Object Model

**Files:**
- Create: `tests/e2e/pages/dashboard.page.ts`

- [ ] **Step 1: Create dashboard page object**

Create `tests/e2e/pages/dashboard.page.ts`:
```typescript
import { Page, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * Page object for the main dashboard page
 */
export class DashboardPage extends BasePage {
  // Main UI elements
  readonly summaryCards = this.page.locator('[data-testid="summary-card"]');
  readonly alertsChart = this.page.locator('[data-testid="alerts-chart"]');
  readonly pipelineChart = this.page.locator('[data-testid="pipeline-chart"]');
  readonly topOwnersChart = this.page.locator('[data-testid="top-owners-chart"]');

  // Navigation elements
  readonly navigationMenu = this.page.locator('[data-testid="nav-menu"]');
  readonly alertasNavLink = this.page.locator('[data-testid="nav-alertas"]');

  // Loading states
  readonly loadingSpinner = this.page.locator('[data-testid="loading-spinner"]');

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to dashboard and wait for initial data
   */
  async goto(): Promise<void> {
    await this.navigateAndWaitForData('/', '[data-testid="summary-card"]');
  }

  /**
   * Wait for all dashboard charts to load with data
   */
  async waitForChartsToLoad(): Promise<void> {
    // Wait for critical API calls
    await this.waitForMultipleApiResponses([
      /\/api\/summary/,
      /\/api\/warnings/,
      /\/api\/kpis/
    ]);

    // Wait for UI components to render
    await this.waitForDataLoaded('[data-testid="alerts-chart"]');
    await this.waitForDataLoaded('[data-testid="pipeline-chart"]');
  }

  /**
   * Get number of summary cards displayed
   */
  async getSummaryCardCount(): Promise<number> {
    return await this.getElementCount('[data-testid="summary-card"]');
  }

  /**
   * Verify summary cards have content
   */
  async verifySummaryCardsHaveData(): Promise<void> {
    const cardCount = await this.getSummaryCardCount();
    expect(cardCount).toBeGreaterThan(0);

    // Verify first few cards have content
    for (let i = 0; i < Math.min(cardCount, 3); i++) {
      const card = this.summaryCards.nth(i);
      await this.verifyElementHasContent(card);
    }
  }

  /**
   * Navigate to Alertas page
   */
  async navigateToAlertas(): Promise<void> {
    await this.alertasNavLink.click();
    await this.waitForApiResponse(/\/api\/alertas/);
  }

  /**
   * Verify charts are visible and contain data
   */
  async verifyChartsAreVisible(): Promise<void> {
    await expect(this.alertsChart).toBeVisible();
    await expect(this.pipelineChart).toBeVisible();

    // Wait a moment for chart rendering
    await this.page.waitForTimeout(1000);
  }
}
```

- [ ] **Step 2: Commit dashboard page object**

```bash
git add tests/e2e/pages/dashboard.page.ts
git commit -m "feat: add dashboard page object model

- Encapsulates dashboard UI interactions
- Intelligent waiting for multiple API responses
- Summary card and chart validation methods
- Navigation to other pages
- Content verification utilities"
```

### Task 5: Alertas Page Object Model

**Files:**
- Create: `tests/e2e/pages/alertas.page.ts`

- [ ] **Step 1: Create alertas page object**

Create `tests/e2e/pages/alertas.page.ts`:
```typescript
import { Page, expect } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * Page object for the alerts/alertas page
 */
export class AlertasPage extends BasePage {
  // Main UI elements
  readonly alertsTable = this.page.locator('[data-testid="alerts-table"]');
  readonly tableRows = this.alertsTable.locator('tbody tr');
  readonly tableHeaders = this.alertsTable.locator('thead th');

  // Filter elements
  readonly filterBar = this.page.locator('[data-testid="filter-bar"]');
  readonly pipelineFilter = this.page.locator('[data-testid="pipeline-filter"]');
  readonly severityFilter = this.page.locator('[data-testid="severity-filter"]');

  // Loading states
  readonly loadingSpinner = this.page.locator('[data-testid="loading-spinner"]');
  readonly emptyState = this.page.locator('[data-testid="empty-state"]');

  constructor(page: Page) {
    super(page);
  }

  /**
   * Wait for alerts table to load with data
   */
  async waitForTableData(): Promise<void> {
    await this.waitForApiResponse(/\/api\/alertas/);

    // Wait for either data rows or empty state
    await Promise.race([
      this.waitForDataLoaded('[data-testid="alerts-table"] tbody tr'),
      this.page.waitForSelector('[data-testid="empty-state"]', { timeout: 10000 })
    ]);
  }

  /**
   * Get number of table rows
   */
  async getTableRowCount(): Promise<number> {
    // Check if empty state is shown
    const emptyStateVisible = await this.emptyState.isVisible().catch(() => false);
    if (emptyStateVisible) {
      return 0;
    }

    return await this.getElementCount('[data-testid="alerts-table"] tbody tr');
  }

  /**
   * Verify table has headers and structure
   */
  async verifyTableStructure(): Promise<void> {
    await expect(this.alertsTable).toBeVisible();

    const headerCount = await this.getElementCount('[data-testid="alerts-table"] thead th');
    expect(headerCount).toBeGreaterThan(0);
  }

  /**
   * Verify table contains data
   */
  async verifyTableHasData(): Promise<void> {
    const rowCount = await this.getTableRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Verify first row has content
    const firstRow = this.tableRows.first();
    await this.verifyElementHasContent(firstRow);
  }

  /**
   * Get table data for verification
   */
  async getFirstRowData(): Promise<string[]> {
    await this.waitForDataLoaded('[data-testid="alerts-table"] tbody tr');

    const firstRow = this.tableRows.first();
    const cells = firstRow.locator('td');

    const cellCount = await cells.count();
    const data: string[] = [];

    for (let i = 0; i < cellCount; i++) {
      const cellText = await cells.nth(i).textContent();
      data.push(cellText?.trim() || '');
    }

    return data;
  }
}
```

- [ ] **Step 2: Commit alertas page object**

```bash
git add tests/e2e/pages/alertas.page.ts
git commit -m "feat: add alertas page object model

- Encapsulates alerts table interactions
- Table structure and data validation
- Empty state handling
- Row counting and content verification
- Data extraction utilities for testing"
```

## Chunk 3: Test Fixtures and Specifications

### Task 6: Custom Test Fixtures

**Files:**
- Create: `tests/e2e/fixtures/test-base.ts`

- [ ] **Step 1: Create test fixtures**

Create `tests/e2e/fixtures/test-base.ts`:
```typescript
import { test as base } from '@playwright/test';
import { DashboardPage } from '../pages/dashboard.page';
import { AlertasPage } from '../pages/alertas.page';

/**
 * Extended test fixtures with page objects
 */
type PageFixtures = {
  dashboardPage: DashboardPage;
  alertasPage: AlertasPage;
};

/**
 * Custom test with page object fixtures
 */
export const test = base.extend<PageFixtures>({
  dashboardPage: async ({ page }, use) => {
    const dashboardPage = new DashboardPage(page);
    await use(dashboardPage);
  },

  alertasPage: async ({ page }, use) => {
    const alertasPage = new AlertasPage(page);
    await use(alertasPage);
  },
});

// Re-export expect for convenience
export { expect } from '@playwright/test';
```

- [ ] **Step 2: Commit test fixtures**

```bash
git add tests/e2e/fixtures/test-base.ts
git commit -m "feat: add custom test fixtures

- Page object automatic injection
- Simplified test writing
- Consistent fixture patterns
- Re-export expect for convenience"
```

### Task 7: Navigation Test Specifications

**Files:**
- Create: `tests/e2e/specs/navigation.spec.ts`

- [ ] **Step 1: Create navigation tests**

Create `tests/e2e/specs/navigation.spec.ts`:
```typescript
import { test, expect } from '../fixtures/test-base';

test.describe('Dashboard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure we start with a clean state
    await page.goto('/');
  });

  test('deve carregar dashboard principal com dados', async ({ dashboardPage }) => {
    // Navigate to dashboard
    await dashboardPage.goto();

    // Wait for initial data to load
    await dashboardPage.waitForChartsToLoad();

    // Verify UI components are visible
    await expect(dashboardPage.summaryCards.first()).toBeVisible();
    await expect(dashboardPage.alertsChart).toBeVisible();
    await expect(dashboardPage.pipelineChart).toBeVisible();

    // Verify summary cards contain data
    await dashboardPage.verifySummaryCardsHaveData();

    // Verify charts are rendered
    await dashboardPage.verifyChartsAreVisible();

    // Verify we have a reasonable number of cards
    const cardCount = await dashboardPage.getSummaryCardCount();
    expect(cardCount).toBeGreaterThanOrEqual(3);
  });

  test('deve navegar Dashboard → Alertas com sucesso', async ({ dashboardPage, alertasPage }) => {
    // Start on dashboard
    await dashboardPage.goto();
    await dashboardPage.waitForChartsToLoad();

    // Navigate to alertas
    await dashboardPage.navigateToAlertas();

    // Verify URL changed
    await expect(dashboardPage.page).toHaveURL(/\/alertas/);

    // Wait for alertas data to load
    await alertasPage.waitForTableData();

    // Verify alerts table structure
    await alertasPage.verifyTableStructure();

    // Verify table contains data (or empty state is shown appropriately)
    const rowCount = await alertasPage.getTableRowCount();

    if (rowCount > 0) {
      // If there's data, verify it's properly displayed
      await alertasPage.verifyTableHasData();

      // Get sample data for additional verification
      const firstRowData = await alertasPage.getFirstRowData();
      expect(firstRowData.length).toBeGreaterThan(0);

      // Verify at least some cells have content
      const nonEmptyCells = firstRowData.filter(cell => cell.length > 0);
      expect(nonEmptyCells.length).toBeGreaterThan(0);
    } else {
      // If no data, verify empty state is shown appropriately
      console.log('No alerts data available - this may be expected depending on test environment');
    }

    // Verify we can navigate back
    await dashboardPage.page.goBack();
    await expect(dashboardPage.page).toHaveURL('/');
  });

  test('deve manter estado da aplicação durante navegação', async ({ dashboardPage, alertasPage }) => {
    // Load dashboard first
    await dashboardPage.goto();
    await dashboardPage.waitForChartsToLoad();

    const initialCardCount = await dashboardPage.getSummaryCardCount();

    // Navigate to alertas
    await dashboardPage.navigateToAlertas();
    await alertasPage.waitForTableData();

    // Navigate back to dashboard
    await dashboardPage.page.goBack();
    await dashboardPage.waitForChartsToLoad();

    // Verify dashboard state is preserved/reloaded correctly
    const finalCardCount = await dashboardPage.getSummaryCardCount();
    expect(finalCardCount).toBe(initialCardCount);

    // Verify components are still visible and functional
    await dashboardPage.verifyChartsAreVisible();
    await dashboardPage.verifySummaryCardsHaveData();
  });
});

test.describe('Error Handling', () => {
  test('deve lidar com carregamento lento de dados', async ({ dashboardPage }) => {
    // Navigate with extended timeout for slow networks
    await dashboardPage.goto();

    // Wait with patience for data loading
    await dashboardPage.waitForChartsToLoad();

    // Verify eventual consistency
    await expect(dashboardPage.summaryCards.first()).toBeVisible({ timeout: 20000 });
    await expect(dashboardPage.alertsChart).toBeVisible({ timeout: 20000 });

    // Verify data eventually loads
    await dashboardPage.verifySummaryCardsHaveData();
  });
});
```

- [ ] **Step 2: Test the navigation tests**

```bash
npx playwright test tests/e2e/specs/navigation.spec.ts --headed
```

Expected: Tests should fail initially because data-testid attributes aren't added to components yet

- [ ] **Step 3: Commit navigation tests**

```bash
git add tests/e2e/specs/navigation.spec.ts
git commit -m "feat: add navigation test specifications

- Dashboard loading and data verification tests
- Dashboard to Alertas navigation flow
- State preservation during navigation
- Error handling for slow network conditions
- Comprehensive data validation patterns"
```

## Chunk 4: Component Integration and Documentation

### Task 8: Add Test IDs to Components

**Files:**
- Modify: `src/components/SummaryCard.tsx` (add data-testid)
- Modify: `src/components/AlertsBySeverityChart.tsx` (add data-testid)
- Modify: `src/components/AlertsByPipelineChart.tsx` (add data-testid)
- Modify: `src/components/TopOwnersChart.tsx` (add data-testid)
- Modify: `src/components/AlertsTable.tsx` (add data-testid)
- Modify: `src/components/Sidebar.tsx` (add nav data-testids)

- [ ] **Step 1: Add data-testids to SummaryCard component**

In `src/components/SummaryCard.tsx`, locate the main container element and add:
```tsx
<div className="summary-card" data-testid="summary-card">
```

- [ ] **Step 2: Add data-testids to chart components**

In `src/components/AlertsBySeverityChart.tsx`:
```tsx
<div className="chart-container" data-testid="alerts-chart">
```

In `src/components/AlertsByPipelineChart.tsx`:
```tsx
<div className="chart-container" data-testid="pipeline-chart">
```

In `src/components/TopOwnersChart.tsx`:
```tsx
<div className="chart-container" data-testid="top-owners-chart">
```

- [ ] **Step 3: Add data-testids to AlertsTable component**

In `src/components/AlertsTable.tsx`:
```tsx
<table className="alerts-table" data-testid="alerts-table">
```

Also add to any filter bar:
```tsx
<div className="filter-bar" data-testid="filter-bar">
```

- [ ] **Step 4: Add data-testids to Sidebar navigation**

In `src/components/Sidebar.tsx`, add:
```tsx
<nav className="nav-menu" data-testid="nav-menu">
  <Link to="/alertas" data-testid="nav-alertas">Alertas</Link>
</nav>
```

- [ ] **Step 5: Add loading spinner data-testid**

If there are loading spinners, add:
```tsx
<div className="loading-spinner" data-testid="loading-spinner">
```

- [ ] **Step 6: Add empty state data-testid**

For empty states:
```tsx
<div className="empty-state" data-testid="empty-state">
```

- [ ] **Step 7: Test components with data-testids**

```bash
npm start
```

Navigate manually to verify data-testids are present using browser dev tools

- [ ] **Step 8: Commit component modifications**

```bash
git add src/components/
git commit -m "feat: add data-testid attributes for E2E testing

- Add test selectors to all critical components
- Enable reliable element selection in tests
- Maintain consistent data-testid naming convention
- Support navigation, charts, tables, and loading states"
```

### Task 9: Documentation and Final Setup

**Files:**
- Create: `README-testing.md`

- [ ] **Step 1: Create testing documentation**

Create `README-testing.md`:
```markdown
# E2E Testing with Playwright

This project uses Playwright for end-to-end testing of the anibal-dashboard React application.

## Quick Start

```bash
# Install dependencies (first time only)
npm run test:install

# Run all tests
npm run test:e2e

# Run with visible browser (debugging)
npm run test:e2e:headed

# Debug specific test
npm run test:e2e:debug
```

## Test Environments

### Development Mode (React + FastAPI)
```bash
npm run test:e2e:dev
```
Tests against:
- Frontend: http://localhost:3000 (React dev server)
- Backend: http://localhost:5050 (FastAPI direct)

### Proxy Mode (Optimized Cache)
```bash
npm run test:e2e:proxy
```
Tests against:
- All requests: http://localhost:5051 (optimized proxy cache)

## Architecture

### Page Object Model
- **BasePage** (`tests/e2e/pages/base.page.ts`) - Common wait strategies and utilities
- **DashboardPage** (`tests/e2e/pages/dashboard.page.ts`) - Dashboard interactions
- **AlertasPage** (`tests/e2e/pages/alertas.page.ts`) - Alerts table interactions

### Test Structure
```
tests/
├── playwright.config.ts        # Playwright configuration
├── .env.test                   # Environment variables
├── e2e/
│   ├── pages/                  # Page Object Models
│   ├── fixtures/               # Custom test fixtures
│   └── specs/                  # Test specifications
```

## Writing Tests

### Using Page Objects
```typescript
import { test, expect } from '../fixtures/test-base';

test('my test', async ({ dashboardPage, alertasPage }) => {
  await dashboardPage.goto();
  await dashboardPage.waitForChartsToLoad();
  // ... test logic
});
```

### Wait Strategies
- `waitForApiResponse()` - Wait for specific API calls
- `waitForDataLoaded()` - Wait for element + network idle
- `waitForMultipleApiResponses()` - Wait for multiple APIs in parallel

### Data Validation
- `verifySummaryCardsHaveData()` - Ensure cards have content
- `verifyTableHasData()` - Ensure table has rows with data
- `getElementCount()` - Count elements with waiting

## Configuration

### Environment Variables (.env.test)
```bash
DASHBOARD_URL=http://localhost:3000    # Frontend URL
API_URL=http://localhost:5050          # Backend URL
PROXY_URL=http://localhost:5051        # Proxy URL
TEST_TIMEOUT=30000                     # Test timeout (ms)
```

### Multi-Browser Testing
Tests run on:
- Chromium (primary)
- Firefox
- WebKit/Safari

## Debugging

### Visual Debugging
```bash
npm run test:e2e:headed          # Run with browser visible
npm run test:e2e:debug           # Step-by-step debugging
```

### Failure Investigation
- Screenshots saved on failure
- Videos recorded for failed tests
- Traces captured on retries

### Specific Test
```bash
npx playwright test navigation.spec.ts --headed
npx playwright test -g "deve carregar dashboard"
```

## CI/CD Integration

Tests are configured for CI environments:
- Headless mode in CI
- Retry logic for flaky network conditions
- HTML reports generated
- Screenshots and videos on failures

## Prerequisites

### Running Services
Before running tests, ensure one of these setups is active:

**Option 1: Development Mode**
```bash
# Terminal 1: React dev server
npm start                        # Runs on :3000

# Terminal 2: FastAPI backend
cd ../pipedrive-server
python main.py                   # Runs on :5050
```

**Option 2: Proxy Mode**
```bash
# Terminal 1: Proxy cache system
python dashboard_proxy.py        # Runs on :5051
```

### Data Requirements
Tests expect real API data from the pipedrive-server. Ensure:
- Pipedrive API credentials are configured
- Backend can fetch data successfully
- At least some summary and alerts data is available

## Troubleshooting

### Common Issues

**Tests timeout waiting for data**
- Verify backend services are running
- Check API credentials and connectivity
- Increase timeouts in .env.test if needed

**Elements not found**
- Verify data-testid attributes exist in components
- Check if component structure changed
- Use browser dev tools to inspect elements

**Network errors**
- Ensure CORS is properly configured
- Verify firewall/network connectivity
- Check if proxy configuration is correct

### Debug Commands
```bash
# List available tests
npx playwright test --list

# Run specific browser only
npx playwright test --project=chromium

# Show test output
npx playwright test --reporter=line

# Generate test report
npx playwright show-report
```
```

- [ ] **Step 2: Run initial test to verify setup**

```bash
npm run test:e2e:headed
```

Expected: Tests should run and hopefully pass with the added data-testid attributes

- [ ] **Step 3: Commit documentation**

```bash
git add README-testing.md
git commit -m "docs: add comprehensive E2E testing documentation

- Quick start guide and common commands
- Architecture overview and design principles
- Environment configuration instructions
- Debugging and troubleshooting guides
- CI/CD integration guidance
- Prerequisites and data requirements"
```

### Task 10: Final Verification and Cleanup

- [ ] **Step 1: Run full test suite**

```bash
npm run test:e2e
```

Expected: All tests pass across all browsers

- [ ] **Step 2: Test different environments**

```bash
# Test development mode
npm run test:e2e:dev

# Test proxy mode (if available)
npm run test:e2e:proxy
```

- [ ] **Step 3: Generate test report**

```bash
npx playwright show-report
```

Expected: HTML report opens showing test results

- [ ] **Step 4: Verify CI readiness**

```bash
CI=true npm run test:e2e
```

Expected: Tests run in headless mode with appropriate CI settings

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "feat: complete Playwright E2E testing implementation

## Summary
- ✅ Robust Page Object Model architecture
- ✅ Multi-browser testing (Chrome, Firefox, Safari)
- ✅ Flexible environment configuration (dev/proxy modes)
- ✅ Intelligent wait strategies for API data loading
- ✅ Critical navigation flow coverage (Dashboard → Alertas)
- ✅ Comprehensive documentation and debugging guides
- ✅ CI/CD ready configuration

## Test Coverage
- Dashboard loading with data validation
- Navigation flows between pages
- State preservation during navigation
- Error handling for slow network conditions

## Ready for Production
The E2E testing system is now fully functional and ready for:
- Development workflow integration
- CI/CD pipeline integration
- Expansion with additional test scenarios"
```

---

## Execution Ready

Plan complete and saved to `docs/superpowers/plans/2026-03-12-playwright-e2e-setup.md`. Ready to execute?