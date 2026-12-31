(function () {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const state = {
    worker: null,
    sequence: 0,
    pending: new Map(),
    ready: false,
    running: false,
    editor: null,
    fallback: null
  };

  const starterQueries = {
    starter: {
      task: "Browse recent orders",
      sql: `SELECT
    order_id,
    order_date,
    order_status,
    order_total
FROM orders
ORDER BY order_date DESC
LIMIT 10;`
    },
    customers: {
      task: "Explore customers",
      sql: `SELECT *
FROM customers
ORDER BY customer_name;`
    },
    filter: {
      task: "Filter delivered orders",
      sql: `SELECT order_id, customer_id, order_date, order_total
FROM orders
WHERE order_status = 'Delivered'
ORDER BY order_total DESC;`
    },
    group: {
      task: "Count orders by status",
      sql: `SELECT order_status, COUNT(*) AS order_count
FROM orders
GROUP BY order_status
ORDER BY order_count DESC;`
    },
    join: {
      task: "Join orders to customers",
      sql: `SELECT
    o.order_id,
    c.customer_name,
    o.order_date,
    o.order_status,
    o.order_total
FROM orders AS o
JOIN customers AS c
    ON o.customer_id = c.customer_id
ORDER BY o.order_date DESC
LIMIT 12;`
    },
    revenue: {
      task: "Revenue by product category",
      sql: `SELECT
    c.category_name,
    ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount_pct / 100.0))::numeric, 2) AS net_revenue
FROM categories AS c
JOIN products AS p ON p.category_id = c.category_id
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o ON o.order_id = oi.order_id
WHERE o.order_status <> 'Cancelled'
GROUP BY c.category_name
ORDER BY net_revenue DESC;`
    },
    media: {
      task: "List documentary titles",
      sql: `SELECT title_name, content_type, genre, release_year
FROM titles
WHERE content_type = 'Documentary'
ORDER BY release_year DESC, title_name;`
    },
    marketing: {
      task: "Summarise campaign budgets by channel",
      sql: `SELECT channel, SUM(budget) AS total_budget
FROM campaigns
GROUP BY channel
ORDER BY total_budget DESC;`
    },
    join_tables: {
      task: "Explore the SQL JOINs video tables",
      sql: `SELECT * FROM join_demo.customers ORDER BY customer_id;

SELECT * FROM join_demo.orders ORDER BY order_id;

SELECT * FROM join_demo.support_tickets ORDER BY ticket_id;

SELECT * FROM join_demo.months ORDER BY month_id;`
    },
    join_inner: {
      task: "INNER JOIN: keep matching customer-order pairs",
      sql: `SELECT c.name, o.order_id, o.amount
FROM join_demo.customers AS c
INNER JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
ORDER BY c.customer_id, o.order_id;`
    },
    join_left: {
      task: "LEFT JOIN: keep every customer",
      sql: `SELECT c.name, o.order_id, o.amount
FROM join_demo.customers AS c
LEFT JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
ORDER BY c.customer_id, o.order_id;`
    },
    join_right: {
      task: "RIGHT JOIN: keep every order, including guest checkout",
      sql: `SELECT c.name, o.order_id, o.customer_id, o.amount
FROM join_demo.customers AS c
RIGHT JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
ORDER BY o.order_id;`
    },
    join_full: {
      task: "FULL OUTER JOIN: keep unmatched rows from both sides",
      sql: `SELECT c.name, o.order_id, o.customer_id, o.amount
FROM join_demo.customers AS c
FULL OUTER JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
ORDER BY COALESCE(c.customer_id, o.customer_id), o.order_id;`
    },
    join_cross: {
      task: "CROSS JOIN: build a customer-by-month grid",
      sql: `SELECT c.name, m.month_name
FROM join_demo.customers AS c
CROSS JOIN join_demo.months AS m
ORDER BY c.customer_id, m.month_id;`
    },
    join_explosion: {
      task: "See why two orders and three tickets create six rows",
      sql: `SELECT
    c.name,
    SUM(o.amount) AS reported_spend,
    COUNT(*) AS joined_rows,
    COUNT(DISTINCT o.order_id) AS distinct_orders
FROM join_demo.customers AS c
JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
JOIN join_demo.support_tickets AS t
    ON t.customer_id = c.customer_id
GROUP BY c.customer_id, c.name
ORDER BY c.customer_id;`
    },
    join_preaggregate: {
      task: "Fix row multiplication by aggregating before joining",
      sql: `WITH order_summary AS (
    SELECT customer_id, SUM(amount) AS spent
    FROM join_demo.orders
    GROUP BY customer_id
),
ticket_summary AS (
    SELECT customer_id, COUNT(*) AS tickets
    FROM join_demo.support_tickets
    GROUP BY customer_id
)
SELECT
    c.name,
    o.spent,
    COALESCE(t.tickets, 0) AS tickets
FROM join_demo.customers AS c
LEFT JOIN order_summary AS o
    ON o.customer_id = c.customer_id
LEFT JOIN ticket_summary AS t
    ON t.customer_id = c.customer_id
ORDER BY c.customer_id;`
    },
    join_where_trap: {
      task: "WHERE after a LEFT JOIN: see why customers disappear",
      sql: `SELECT c.name, o.order_id, o.amount
FROM join_demo.customers AS c
LEFT JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
WHERE o.amount > 50
ORDER BY c.customer_id, o.order_id;`
    },
    join_on_filter: {
      task: "Put the order filter in ON to preserve every customer",
      sql: `SELECT c.name, o.order_id, o.amount
FROM join_demo.customers AS c
LEFT JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
   AND o.amount > 50
ORDER BY c.customer_id, o.order_id;`
    },
    join_quiz_tickets: {
      task: "Quiz: customers LEFT JOIN support tickets (five rows)",
      sql: `SELECT c.name, t.ticket_id
FROM join_demo.customers AS c
LEFT JOIN join_demo.support_tickets AS t
    ON t.customer_id = c.customer_id
ORDER BY c.customer_id, t.ticket_id;`
    },
    join_quiz_inner: {
      task: "Quiz: customers INNER JOIN orders (three rows)",
      sql: `SELECT c.name, o.order_id
FROM join_demo.customers AS c
INNER JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
ORDER BY c.customer_id, o.order_id;`
    },
    join_quiz_both: {
      task: "Quiz: LEFT JOIN orders, then LEFT JOIN tickets (eight rows)",
      sql: `SELECT c.name, o.order_id, t.ticket_id
FROM join_demo.customers AS c
LEFT JOIN join_demo.orders AS o
    ON o.customer_id = c.customer_id
LEFT JOIN join_demo.support_tickets AS t
    ON t.customer_id = c.customer_id
ORDER BY c.customer_id, o.order_id, t.ticket_id;`
    },
    perf_tables: {
      task: "Explore the PostgreSQL performance dataset",
      sql: `SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'performance_lab'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;`
    },
    perf_version: {
      task: "Check the PostgreSQL version running in this lab",
      sql: `SELECT version();`
    },
    perf_explain: {
      task: "Pattern 1: EXPLAIN shows the planned route",
      sql: `EXPLAIN
SELECT order_id, customer_id, order_date, amount
FROM performance_lab.orders
WHERE customer_id = 4242;`
    },
    perf_buffers: {
      task: "Pattern 2: inspect execution and buffer activity",
      sql: `EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, customer_id, order_date, amount
FROM performance_lab.orders
WHERE customer_id = 4242;`
    },
    perf_index: {
      task: "Pattern 3: create a B-tree index and compare the plan",
      sql: `CREATE INDEX IF NOT EXISTS perf_orders_customer_id_idx
    ON performance_lab.orders (customer_id);

ANALYZE performance_lab.orders;

EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, customer_id, order_date, amount
FROM performance_lab.orders
WHERE customer_id = 4242;`
    },
    perf_covering: {
      task: "Pattern 3: try a covering index",
      sql: `CREATE INDEX IF NOT EXISTS perf_orders_customer_cover_idx
    ON performance_lab.orders (customer_id)
    INCLUDE (order_date, amount);

EXPLAIN (ANALYZE, BUFFERS)
SELECT customer_id, order_date, amount
FROM performance_lab.orders
WHERE customer_id = 4242;`
    },
    perf_sargable: {
      task: "Pattern 4: compare a function-wrapped date with a date range",
      sql: `-- Function on the indexed column:
EXPLAIN
SELECT order_id, order_date, amount
FROM performance_lab.orders
WHERE DATE_TRUNC('month', order_date::timestamp)
      = TIMESTAMP '2025-03-01 00:00:00';

-- Search the raw date column with a half-open range:
EXPLAIN
SELECT order_id, order_date, amount
FROM performance_lab.orders
WHERE order_date >= DATE '2025-03-01'
  AND order_date <  DATE '2025-04-01';`
    },
    perf_cast: {
      task: "Pattern 4: compare a cast on the column with a typed predicate",
      sql: `-- Casting the indexed integer column changes the expression:
EXPLAIN
SELECT order_id, customer_id
FROM performance_lab.orders
WHERE customer_id::text = '4242';

-- Keep the column in its native type:
EXPLAIN
SELECT order_id, customer_id
FROM performance_lab.orders
WHERE customer_id = 4242;`
    },
    perf_wildcard: {
      task: "Pattern 4: see why a leading wildcard challenges a B-tree",
      sql: `EXPLAIN
SELECT order_id, reference_code
FROM performance_lab.orders
WHERE reference_code LIKE '%202503%';`
    },
    perf_skip_scan: {
      task: "Pattern 4 bonus: PostgreSQL 18+ B-tree skip scan",
      sql: `CREATE INDEX IF NOT EXISTS perf_orders_status_date_idx
    ON performance_lab.orders (order_status, order_date);

EXPLAIN
SELECT order_id, order_status, order_date
FROM performance_lab.orders
WHERE order_date >= DATE '2025-03-01'
  AND order_date <  DATE '2025-04-01';`
    },
    perf_stats_before: {
      task: "Pattern 5: inspect estimates after a sudden data change",
      sql: `EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, order_date, region, order_total
FROM performance_lab.flash_sale_orders
WHERE order_date = DATE '2026-11-29';`
    },
    perf_stats_after: {
      task: "Pattern 5: refresh planner statistics with ANALYZE",
      sql: `ANALYZE performance_lab.flash_sale_orders;

EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, order_date, region, order_total
FROM performance_lab.flash_sale_orders
WHERE order_date = DATE '2026-11-29';`
    },
    perf_join_hash: {
      task: "Pattern 6: inspect a broad customer-orders join",
      sql: `EXPLAIN (ANALYZE, BUFFERS)
SELECT c.region, COUNT(*) AS order_count, SUM(o.amount) AS revenue
FROM performance_lab.customers AS c
JOIN performance_lab.orders AS o
  ON o.customer_id = c.customer_id
GROUP BY c.region
ORDER BY c.region;`
    },
    perf_join_nested: {
      task: "Pattern 6: inspect a selective join for one customer",
      sql: `EXPLAIN (ANALYZE, BUFFERS)
SELECT c.customer_name, o.order_id, o.amount
FROM performance_lab.customers AS c
JOIN performance_lab.orders AS o
  ON o.customer_id = c.customer_id
WHERE c.customer_id = 4242;`
    },
    perf_join_merge: {
      task: "Pattern 6: compare a merge-join plan",
      sql: `-- Temporarily discourage the other join methods to study a merge plan.
SET enable_hashjoin = off;
SET enable_nestloop = off;

EXPLAIN
SELECT c.customer_id, c.region, o.order_id, o.amount
FROM performance_lab.customers AS c
JOIN performance_lab.orders AS o
  ON o.customer_id = c.customer_id;

RESET enable_hashjoin;
RESET enable_nestloop;`
    },
    perf_mvcc: {
      task: "Pattern 7: inspect the event table before and after changes",
      sql: `SELECT relname, n_live_tup, n_dead_tup,
       last_vacuum, last_autovacuum, last_analyze
FROM pg_stat_user_tables
WHERE schemaname = 'performance_lab'
  AND relname = 'event_log';

SELECT event_status, COUNT(*) AS event_count
FROM performance_lab.event_log
GROUP BY event_status
ORDER BY event_status;`
    },
    perf_update_events: {
      task: "Pattern 7: create new row versions with UPDATE and DELETE",
      sql: `UPDATE performance_lab.event_log
SET event_status = 'archived'
WHERE event_id % 3 = 0;

DELETE FROM performance_lab.event_log
WHERE event_id % 10 = 0;

SELECT relname, n_live_tup, n_dead_tup
FROM pg_stat_user_tables
WHERE schemaname = 'performance_lab'
  AND relname = 'event_log';`
    },
    perf_vacuum: {
      task: "Pattern 7: reclaim reusable space with VACUUM",
      sql: `VACUUM (ANALYZE) performance_lab.event_log;`
    },
    perf_partition: {
      task: "Pattern 8: inspect monthly partition pruning",
      sql: `EXPLAIN (ANALYZE, BUFFERS)
SELECT COUNT(*) AS february_orders,
       SUM(amount) AS february_revenue
FROM performance_lab.monthly_orders
WHERE order_date >= DATE '2026-02-01'
  AND order_date <  DATE '2026-03-01';`
    },
    perf_audit: {
      task: "Pattern 8: run the five-question plan audit",
      sql: `EXPLAIN (ANALYZE, BUFFERS)
SELECT c.region, COUNT(*) AS order_count, SUM(o.amount) AS revenue
FROM performance_lab.customers AS c
JOIN performance_lab.orders AS o
  ON o.customer_id = c.customer_id
WHERE o.order_date >= DATE '2026-01-01'
  AND o.order_date <  DATE '2026-04-01'
GROUP BY c.region
ORDER BY revenue DESC;`
    }
  };

  function setEngineState(label, mode) {
    const node = $("#engineState");
    node.className = "engine-state" + (mode ? ` ${mode}` : "");
    node.innerHTML = `<i></i>${label}`;
  }

  function setHint(text) {
    $("#runHint").textContent = text;
  }

  function setEditorValue(value) {
    if (state.editor) state.editor.setValue(value);
    else if (state.fallback) state.fallback.value = value;
  }

  function getEditorValue() {
    if (state.editor) return state.editor.getValue();
    return state.fallback ? state.fallback.value : "";
  }

  function buildWorker() {
    const worker = new Worker("worker.js", { type: "module", name: "stratocrux-pglite" });
    worker.addEventListener("message", (event) => {
      const message = event.data || {};
      const pending = state.pending.get(message.requestId);
      if (!pending) return;
      clearTimeout(pending.timer);
      state.pending.delete(message.requestId);
      if (message.ok) pending.resolve(message.data);
      else pending.reject(new Error(message.error || "The database could not complete that request."));
    });
    worker.addEventListener("error", (event) => {
      const message = event.message || "The SQL engine stopped unexpectedly.";
      for (const pending of state.pending.values()) {
        clearTimeout(pending.timer);
        pending.reject(new Error(message));
      }
      state.pending.clear();
      state.ready = false;
      setEngineState("ENGINE ERROR / RELOAD TO RETRY", "error");
      setHint("The database worker stopped. Reload this page to start a fresh sandbox.");
      $("#runButton").disabled = true;
      $("#resetButton").disabled = true;
    });
    return worker;
  }

  function request(action, payload, timeoutMs) {
    return new Promise((resolve, reject) => {
      const requestId = ++state.sequence;
      const timer = setTimeout(() => {
        state.pending.delete(requestId);
        reject(new Error("The request took too long. Reload the page to start a fresh sandbox."));
      }, timeoutMs || 30000);
      state.pending.set(requestId, { resolve, reject, timer });
      state.worker.postMessage({ requestId, action, ...(payload || {}) });
    });
  }

  function renderSchema(tables) {
    const target = $("#tableList");
    target.replaceChildren();
    $("#tableCount").textContent = `${tables.length} TABLES`;

    const groups = [
      { label: "COMMERCE", schema: "public", names: ["customers", "categories", "products", "orders", "order_items", "payments"] },
      { label: "MEDIA", schema: "public", names: ["viewers", "titles", "watch_history"] },
      { label: "MARKETING", schema: "public", names: ["campaigns", "contacts", "campaign_touches"] },
      { label: "JOIN DEMO / VIDEO DATA", schema: "join_demo", names: ["customers", "orders", "support_tickets", "months"] },
      { label: "POSTGRESQL PERFORMANCE / VIDEO DATA", schema: "performance_lab", names: ["customers", "orders", "flash_sale_orders", "event_log", "monthly_orders", "monthly_orders_2026_01", "monthly_orders_2026_02", "monthly_orders_2026_03"] }
    ];

    groups.forEach((group) => {
      const groupedTables = tables.filter((table) => table.schema === group.schema && group.names.includes(table.name));
      if (!groupedTables.length) return;
      const wrapper = document.createElement("div");
      wrapper.className = "table-group";
      const heading = document.createElement("div");
      heading.className = "table-group-heading";
      heading.textContent = group.label;
      wrapper.appendChild(heading);
      groupedTables.forEach((table) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "table-item";
        const qualifiedName = table.schema === "public" ? quoteIdentifier(table.name) : `${quoteIdentifier(table.schema)}.${quoteIdentifier(table.name)}`;
        const displayName = table.schema === "public" ? table.name : `${table.schema}.${table.name}`;
        button.innerHTML = `${escapeHtml(displayName)}<small>${table.columns.length} COLUMNS · VIEW SAMPLE</small>`;
        button.title = `Load a preview query for ${displayName}`;
        button.addEventListener("click", () => {
          setEditorValue(`SELECT *\nFROM ${qualifiedName}\nLIMIT 20;`);
          setHint(`Loaded a preview query for ${displayName}. Press Run Query.`);
          if (state.editor) state.editor.focus();
        });
        wrapper.appendChild(button);
      });
      target.appendChild(wrapper);
    });
  }

  function quoteIdentifier(value) {
    return `"${String(value).replaceAll('"', '""')}"`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function clearOutput() {
    $("#resultOutput").replaceChildren();
    $("#resultMeta").textContent = "WAITING FOR QUERY";
  }

  function renderResults(results, elapsedMs) {
    const output = $("#resultOutput");
    output.replaceChildren();
    const meaningful = Array.isArray(results) ? results : [];
    let visibleRows = 0;
    let sets = 0;

    meaningful.forEach((result, index) => {
      const hasColumns = Array.isArray(result.columns) && result.columns.length > 0;
      const rows = Array.isArray(result.rows) ? result.rows : [];
      const block = document.createElement("div");
      block.className = "result-block";
      const summary = document.createElement("div");
      summary.className = "result-summary";
      const left = document.createElement("span");
      const right = document.createElement("b");
      left.textContent = `${index + 1}. ${result.command || "STATEMENT"}`;
      right.textContent = hasColumns ? `${rows.length} ROWS RETURNED` : `${result.affectedRows ?? result.rowCount ?? 0} ROWS AFFECTED`;
      summary.append(left, right);
      block.appendChild(summary);

      if (hasColumns) {
        sets += 1;
        visibleRows += rows.length;
        const wrap = document.createElement("div");
        wrap.className = "result-table-wrap";
        const table = document.createElement("table");
        table.className = "result-table";
        const thead = document.createElement("thead");
        const headRow = document.createElement("tr");
        result.columns.forEach((column) => {
          const th = document.createElement("th");
          th.textContent = column;
          headRow.appendChild(th);
        });
        thead.appendChild(headRow);
        table.appendChild(thead);
        const tbody = document.createElement("tbody");
        rows.slice(0, 100).forEach((row) => {
          const tr = document.createElement("tr");
          result.columns.forEach((column) => {
            const td = document.createElement("td");
            const value = row[column];
            if (value === null || value === undefined) {
              td.textContent = "NULL";
              td.className = "null-value";
            } else if (typeof value === "object") {
              td.textContent = JSON.stringify(value);
            } else {
              td.textContent = String(value);
            }
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        wrap.appendChild(table);
        block.appendChild(wrap);
        if (rows.length > 100) {
          const warning = document.createElement("div");
          warning.className = "result-warning";
          warning.textContent = `Showing the first 100 of ${rows.length} returned rows.`;
          block.appendChild(warning);
        }
      } else {
        const message = document.createElement("div");
        message.className = "result-message";
        message.textContent = `${result.command || "Statement"} completed. ${result.affectedRows ?? result.rowCount ?? 0} row(s) affected.`;
        block.appendChild(message);
      }
      output.appendChild(block);
    });

    if (!meaningful.length) {
      const message = document.createElement("div");
      message.className = "result-message";
      message.textContent = "The query completed. No result set was returned.";
      output.appendChild(message);
    }
    $("#resultMeta").textContent = `${sets} RESULT SET${sets === 1 ? "" : "S"} · ${visibleRows} ROWS · ${(elapsedMs / 1000).toFixed(2)}S`;
  }

  function renderError(error) {
    const output = $("#resultOutput");
    output.replaceChildren();
    const message = document.createElement("div");
    message.className = "result-message error-message";
    message.textContent = error.message || String(error);
    output.appendChild(message);
    $("#resultMeta").textContent = "QUERY ERROR";
  }

  async function runQuery() {
    if (!state.ready || state.running) return;
    const sql = getEditorValue().trim();
    if (!sql) {
      setHint("Write a query first.");
      return;
    }
    state.running = true;
    $("#runButton").disabled = true;
    $("#runButton").textContent = "RUNNING…";
    setHint("Executing query in your browser…");
    clearOutput();
    const startedAt = performance.now();
    try {
      const data = await request("run", { sql }, 22000);
      renderResults(data.results, performance.now() - startedAt);
      setHint("Query complete. Your changes remain in this temporary browser session.");
    } catch (error) {
      renderError(error);
      setHint("Review the error, adjust your query and try again.");
    } finally {
      state.running = false;
      $("#runButton").disabled = !state.ready;
      $("#runButton").innerHTML = "<span>▶</span> RUN QUERY";
    }
  }

  async function resetDatabase() {
    if (!state.ready || state.running) return;
    const confirmed = window.confirm("Reset all SQL Lab datasets to their original sample data? Your table changes in this browser session will be lost.");
    if (!confirmed) return;
    state.running = true;
    $("#resetButton").disabled = true;
    $("#runButton").disabled = true;
    setHint("Rebuilding all original SQL Lab datasets…");
    setEngineState("RESETTING DATABASE", "");
    try {
      const data = await request("reset", {}, 45000);
      renderSchema(data.tables);
      setEditorValue(starterQueries.starter.sql);
      clearOutput();
      setEngineState("DATABASE READY", "ready");
      setHint("All SQL Lab datasets restored to their original sample data.");
    } catch (error) {
      renderError(error);
      setEngineState("RESET FAILED", "error");
      setHint(error.message);
    } finally {
      state.running = false;
      $("#runButton").disabled = !state.ready;
      $("#resetButton").disabled = !state.ready;
    }
  }

  function initialiseEditor() {
    const textarea = $("#sqlInput");
    if (window.CodeMirror) {
      state.editor = window.CodeMirror.fromTextArea(textarea, {
        mode: "text/x-pgsql",
        theme: "material-darker",
        lineNumbers: true,
        lineWrapping: false,
        indentUnit: 4,
        tabSize: 4,
        autofocus: false,
        matchBrackets: true,
        extraKeys: {
          "Ctrl-Enter": runQuery,
          "Cmd-Enter": runQuery,
          Tab: (editor) => editor.execCommand("insertSoftTab")
        }
      });
    } else {
      state.fallback = textarea;
      setHint("Code editor library unavailable; using the basic text editor. SQL execution can still work.");
    }
  }

  function bindControls() {
    $("#runButton").addEventListener("click", runQuery);
    $("#resetButton").addEventListener("click", resetDatabase);
    $("#clearButton").addEventListener("click", () => {
      setEditorValue("");
      clearOutput();
      if (state.editor) state.editor.focus();
    });
    $("#exampleSelect").addEventListener("change", (event) => {
      const example = starterQueries[event.target.value];
      if (example) {
        setEditorValue(example.sql);
        setHint(`Loaded: ${example.task}. Press Run Query when ready.`);
        if (state.editor) state.editor.focus();
      }
    });
    document.querySelectorAll("[data-query]").forEach((button) => {
      button.addEventListener("click", () => {
        setEditorValue(button.dataset.query);
        setHint("Example query loaded. Press Run Query.");
        if (state.editor) state.editor.focus();
      });
    });
  }

  async function start() {
    initialiseEditor();
    bindControls();
    setEngineState("CONNECTING TO DATABASE", "");
    state.worker = buildWorker();
    try {
      const data = await request("init", {}, 90000);
      renderSchema(data.tables);
      state.ready = true;
      const requestedExample = new URLSearchParams(window.location.search).get("example");
      const hasDeepLinkedExample = Boolean(requestedExample && starterQueries[requestedExample]);
      if (hasDeepLinkedExample) {
        $("#exampleSelect").value = requestedExample;
        setEditorValue(starterQueries[requestedExample].sql);
      }
      $("#runButton").disabled = false;
      $("#resetButton").disabled = false;
      setEngineState("DATABASE READY", "ready");
      setHint(hasDeepLinkedExample
        ? `Loaded: ${starterQueries[requestedExample].task}. Press Run Query when ready.`
        : "Ready. Press Ctrl / Cmd + Enter or Run Query.");
    } catch (error) {
      setEngineState("COULD NOT START ENGINE", "error");
      setHint(error.message + " Check your internet connection and reload the page.");
      const output = $("#resultOutput");
      output.replaceChildren();
      const message = document.createElement("div");
      message.className = "result-message error-message";
      message.textContent = "The PostgreSQL engine could not start. It is downloaded from the PGlite CDN the first time you open the lab. Check that your browser can access jsDelivr, then reload.";
      output.appendChild(message);
      $("#resultMeta").textContent = "ENGINE NOT READY";
    }
  }

  document.addEventListener("DOMContentLoaded", start);
})();
