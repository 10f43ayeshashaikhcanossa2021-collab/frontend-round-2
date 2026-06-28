/**
 * ============================================================================
 * OFFICIAL HACKATHON TELEMETRY PIPELINE ENGINE (dataStream.js)
 * ============================================================================
 * Fixed for automation_projects.csv column schema:
 *   project_id, company_id, project_name, start_date, completion_date,
 *   project_status, automation_type, robots_deployed, budget_usd,
 *   annual_savings_usd, roi_percent, department, implementation_partner,
 *   country, industry, employee_hours_saved, ai_enabled, cloud_deployment
 *
 * Fixes applied:
 *  1. Type-casting now uses actual CSV column names (robots_deployed,
 *     annual_savings_usd, roi_percent, employee_hours_saved, budget_usd).
 *  2. Live mutation tick now mutates actual CSV fields, not phantom fields.
 *  3. initializeRpaStream now returns an unsubscribe function so React's
 *     useEffect cleanup can stop the interval (prevents isInitialized lock-out
 *     on hot-reload / React StrictMode double-invoke).
 * ============================================================================
 */

(function () {
  // Mutable fields that the live tick is allowed to fluctuate
  const MUTABLE_INT_FIELDS = ['robots_deployed', 'annual_savings_usd', 'employee_hours_saved', 'budget_usd'];
  const MUTABLE_FLOAT_FIELDS = ['roi_percent'];

  // Statuses that can be randomly cycled during live updates
  const LIVE_STATUSES = ['Active', 'Completed', 'Planned'];

  const randomRange = (min, max) => Math.random() * (max - min) + min;

  /**
   * parseCSV
   * Parses the CSV text into an array of row objects.
   * Correctly casts numeric types using the actual column names from
   * automation_projects.csv.
   */
  const parseCSV = (csvText) => {
    console.log('⚡ [Pipeline Engine] Parsing automation_projects.csv into Memory Pool...');

    // Normalise line endings (handles \r\n from Windows-style CSVs)
    const lines = csvText.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

    // Auto-detect delimiter: prefer tab if header has more tab-separated fields
    const firstLine = lines[0];
    const delimiter = firstLine.split('\t').length > firstLine.split(',').length ? '\t' : ',';
    const headers = firstLine.split(delimiter).map(h => h.trim());

    // Integer fields that exist in automation_projects.csv
    const integerFields = new Set([
      'robots_deployed',
      'annual_savings_usd',
      'employee_hours_saved',
      'budget_usd',
      'founded_year',   // kept for compatibility if present
      'employee_count', // kept for compatibility with other CSVs
      'customer_count',
    ]);

    // Float fields that exist in automation_projects.csv
    const floatFields = new Set([
      'roi_percent',
      'market_share_percent', // kept for compatibility
    ]);

    const parsedData = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = line.split(delimiter);

      // Skip rows where field count doesn't match — malformed lines
      if (values.length !== headers.length) continue;

      const row = { internal_uid: `uid-row-${i}` };

      headers.forEach((header, idx) => {
        const raw = values[idx] ? values[idx].trim() : '';

        if (integerFields.has(header)) {
          const parsed = parseInt(raw, 10);
          row[header] = isNaN(parsed) ? 0 : parsed;
        } else if (floatFields.has(header)) {
          const parsed = parseFloat(raw);
          row[header] = isNaN(parsed) ? 0.0 : parsed;
        } else {
          // String / date / boolean fields — store as-is
          row[header] = raw;
        }
      });

      parsedData.push(row);
    }

    console.log(`✅ [Pipeline Engine] Parsed ${parsedData.length} rows from CSV.`);
    return parsedData;
  };

  /**
   * initializeRpaStream
   *
   * Loads the CSV, populates the in-memory pool, then fires a 200ms telemetry
   * tick that mutates only the mutable numeric fields and occasionally cycles
   * project_status to simulate live RPA monitoring.
   *
   * Returns an unsubscribe function so callers (React useEffect) can cleanly
   * stop the interval on component unmount or hot-reload.
   */
  window.initializeRpaStream = async function (callback, csvUrl, onSeed) {
    // Resolve URL: accept explicit argument or fall back to the actual CSV name
    const resolvedUrl = csvUrl || '/automation_projects.csv';

    if (typeof callback !== 'function') {
      console.error('❌ [Pipeline Error] initializeRpaStream requires a callback function.');
      return () => {};
    }

    let intervalId = null;
    let memoryPool = [];

    // Unsubscribe function returned to the caller
    const unsubscribe = () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
        console.log('🛑 [Pipeline Engine] Stream unsubscribed and interval cleared.');
      }
    };

    try {
      console.log(`📦 [Pipeline Engine] Fetching: ${resolvedUrl}`);
      const response = await fetch(resolvedUrl);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} — could not load ${resolvedUrl}`);
      }

      const csvText = await response.text();
      memoryPool = parseCSV(csvText);

      if (memoryPool.length === 0) {
        throw new Error('CSV parsed to 0 rows — check file path and format.');
      }

      console.log(`🚀 [Pipeline Engine] Starting 200ms telemetry firehose over ${memoryPool.length} records...`);

      // Fire the full seed batch so the UI can populate immediately
      if (typeof onSeed === 'function') {
        console.log('🌱 [Pipeline Engine] Firing full seed batch to client...');
        onSeed([...memoryPool]);
      } else {
        // Fallback: send all rows via the normal callback as one big initial batch
        callback([...memoryPool]);
      }

      intervalId = setInterval(() => {
        if (memoryPool.length === 0) return;

        // 5–50 records per tick
        const batchSize = Math.floor(randomRange(5, 50));
        const incomingBatch = [];

        for (let i = 0; i < batchSize; i++) {
          const targetIndex = Math.floor(randomRange(0, memoryPool.length));
          // Shallow clone so we never mutate while iterating
          const row = Object.assign({}, memoryPool[targetIndex]);

          const isAnomaly = Math.random() > 0.95; // 5% chance of large volatility spike

          if (isAnomaly) {
            // Large macro volatility — mirrors original intent
            row.annual_savings_usd   = Math.max(0, row.annual_savings_usd   + Math.floor(randomRange(-5000000, 5000000)));
            row.employee_hours_saved = Math.max(0, row.employee_hours_saved + Math.floor(randomRange(-5000, 5000)));
            row.roi_percent          = Math.max(0, parseFloat((row.roi_percent + randomRange(-20, 20)).toFixed(2)));
            // Occasionally flip status on anomaly
            if (Math.random() > 0.5) row.project_status = 'Active';
          } else {
            // Normal telemetry noise — only mutable fields
            row.annual_savings_usd   = Math.max(0, row.annual_savings_usd   + Math.floor(randomRange(-50000, 100000)));
            row.robots_deployed      = Math.max(1, row.robots_deployed      + Math.floor(randomRange(-2, 5)));
            row.employee_hours_saved = Math.max(0, row.employee_hours_saved + Math.floor(randomRange(-100, 300)));
            row.roi_percent          = Math.max(0, parseFloat((row.roi_percent + randomRange(-1, 2)).toFixed(2)));
            // Small chance of status change
            if (Math.random() > 0.97) {
              row.project_status = LIVE_STATUSES[Math.floor(Math.random() * LIVE_STATUSES.length)];
            }
          }

          // Write mutated clone back to pool so next tick sees updated values
          memoryPool[targetIndex] = row;
          incomingBatch.push(row);
        }

        callback(incomingBatch);
      }, 200);

    } catch (error) {
      console.error('❌ [Pipeline Critical Crash]', error.message);
      console.error('👉 Ensure automation_projects.csv is in your /public folder and the dev server is running.');
    }

    return unsubscribe;
  };
})();
