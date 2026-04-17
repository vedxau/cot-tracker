import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine 
} from 'recharts';
import { 
  RefreshCw, Copy, Check, Moon, Sun, AlertTriangle 
} from 'lucide-react';

/* ============================
  CONSTANTS & CONFIG
============================ */
const BASE_URL = 'https://publicreporting.cftc.gov/resource/6dca-aqww.json';

const MARKETS = {
  GOLD: { name: 'GOLD', code: '088691', symbol: 'GC', target: -80000, accent: 'var(--gold)' },
  SILVER: { name: 'SILVER', code: '084691', symbol: 'SI', target: -12000, accent: 'var(--silver)' }
};

const STAGES = {
  1: { color: 'var(--red)', label: 'Heavy Shorting', hint: 'Banks piling in shorts. Wait.' },
  2: { color: 'var(--gold)', label: 'Early Warning', hint: 'First improvement seen. Prepare your list.' },
  3: { color: 'var(--blue)', label: 'Covering Phase', hint: 'Banks covering steadily. Watch for entry.' },
  4: { color: 'var(--green)', label: 'Confirmed Bottom', hint: 'Near target. High-probability long zone.' }
};

/* ============================
  STYLES (Injected via style tag)
============================ */
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&family=Syne:wght@400..800&display=swap');

  :root {
    --bg: #080808;
    --surface: #0f0f0f;
    --surface2: #141414;
    --border: #1e1e1e;
    --border-hi: #2a2a2a;
    --text: #E8E0CC;
    --muted: #4a4a4a;
    --gold: #FFB800;
    --red: #FF4444;
    --blue: #4FC3F7;
    --green: #00E676;
    --silver: #C8D8E8;
  }

  [data-theme="light"] {
    --bg: #F5F0E8;
    --surface: #FFFFFF;
    --surface2: #f9f9f9;
    --border: #E8E0D0;
    --border-hi: #d0c8b8;
    --text: #1A1A1A;
    --muted: #888888;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  
  body {
    background-color: var(--bg);
    color: var(--text);
    font-family: 'Syne', sans-serif;
    background-image: radial-gradient(circle, var(--surface2) 1px, transparent 1px);
    background-size: 24px 24px;
    min-height: 100vh;
    transition: background-color 0.3s ease, color 0.3s ease;
  }

  /* Custom Scrollbar */
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: var(--surface); }
  ::-webkit-scrollbar-thumb { background: var(--border-hi); border-radius: 2px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--gold); }

  /* Typography */
  h1, h2, h3, h4, .uppercase-wide {
    font-family: 'Syne', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }
  .mono { font-family: 'Courier Prime', monospace; }

  /* Animations */
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes pulse {
    0%, 100% { transform: scale(1); opacity: 0.8; }
    50% { transform: scale(1.4); opacity: 1; }
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  @keyframes stripe-scroll { 
    from { background-position: 0 0; } 
    to { background-position: 32px 0; } 
  }

  .fade-up { animation: fadeUp 0.6s ease-out forwards; opacity: 0; }
  .delay-1 { animation-delay: 80ms; }
  .delay-2 { animation-delay: 160ms; }
  .delay-3 { animation-delay: 240ms; }
  
  .spin-icon { animation: spin 1s linear infinite; }
  .pulse-dot { 
    width: 6px; height: 6px; border-radius: 50%; 
    background-color: var(--gold); 
    box-shadow: 0 0 8px var(--gold);
    animation: pulse 1.4s ease-in-out infinite; 
    display: inline-block;
  }

  /* Components */
  .card-base {
    background-color: var(--surface);
    border: 1px solid var(--border);
    border-radius: 4px;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .card-hover-gold:hover {
    border-color: var(--gold);
    box-shadow: 0 0 12px rgba(255, 184, 0, 0.2);
  }
  .card-hover-silver:hover {
    border-color: var(--silver);
    box-shadow: 0 0 12px rgba(200, 216, 232, 0.2);
  }

  .btn-primary {
    background-color: var(--gold);
    color: #080808;
    border: none;
    border-radius: 2px;
    padding: 8px 16px;
    cursor: pointer;
    font-family: 'Syne';
    text-transform: uppercase;
    letter-spacing: 0.1em;
    font-weight: 600;
    transition: all 0.15s ease;
    display: flex; align-items: center; gap: 8px;
  }
  .btn-primary:hover:not(:disabled) {
    filter: brightness(1.1);
    transform: scale(1.01);
  }
  .btn-primary:active:not(:disabled) { transform: scale(0.98); }
  .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

  .btn-outline {
    background-color: transparent;
    color: var(--text);
    border: 1px solid var(--border-hi);
    border-radius: 2px;
    padding: 8px 16px;
    cursor: pointer;
    font-family: 'Syne';
    text-transform: uppercase;
    letter-spacing: 0.1em;
    transition: all 0.15s ease;
    display: flex; align-items: center; gap: 8px;
  }
  .btn-outline:hover {
    border-color: var(--gold);
    color: var(--gold);
  }

  .tabs-container { border-bottom: 1px solid var(--border); display: flex; gap: 32px; padding: 0 24px; }
  .tab {
    padding: 16px 0;
    cursor: pointer;
    color: var(--muted);
    font-family: 'Syne'; text-transform: uppercase; letter-spacing: 0.12em; font-size: 13px;
    border-bottom: 2px solid transparent;
    transition: all 0.2s ease;
  }
  .tab.active { color: var(--gold); border-bottom-color: var(--gold); }

  .progress-stripes {
    height: 8px;
    background-image: repeating-linear-gradient(
      45deg,
      var(--red) 0px, var(--red) 8px,
      var(--gold) 8px, var(--gold) 16px
    );
    animation: stripe-scroll 1s linear infinite;
    transition: width 0.5s ease-out;
  }

  .shimmer {
    background: linear-gradient(90deg, var(--surface) 25%, var(--border) 50%, var(--surface) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
  }
  @keyframes shimmer { to { background-position: -200% 0; } }

  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid var(--border); }
  th { font-family: 'Syne'; font-size: 11px; letter-spacing: 0.1em; color: var(--muted); }
  td { font-family: 'Courier Prime'; font-size: 14px; }
`;

/* ============================
  HELPERS
============================ */
const formatNum = (num) => num?.toLocaleString('en-US') || '0';

// Animated CountUp component
const CountUp = ({ end, duration = 600, color = 'var(--text)' }) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // ease-out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(ease * end));
      if (progress < 1) window.requestAnimationFrame(step);
      else setValue(end);
    };
    window.requestAnimationFrame(step);
  }, [end, duration]);
  return <span style={{ color }}>{formatNum(value)}</span>;
};

// Generates the required API url
const buildFetchUrl = (marketCode) => {
  const query = `$where=cftc_contract_market_code='${marketCode}'&$order=report_date_as_yyyy_mm_dd%20DESC&$limit=14`;
  return `${BASE_URL}?${query}`;
};

// Determines stage logic
const getStageInfo = (change, progress) => {
  if (change < 0 && progress < 10) return 1;
  if (change > 0 && progress < 20) return 2;
  if (progress < 55) return 3;
  return 4;
};

/* ============================
  MAIN COMPONENT
============================ */
export default function COTTracker() {
  const [theme, setTheme] = useState('dark');
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastScan, setLastScan] = useState(null);

  const [goldData, setGoldData] = useState([]);
  const [silverData, setSilverData] = useState([]);
  
  const [goldMetrics, setGoldMetrics] = useState(null);
  const [silverMetrics, setSilverMetrics] = useState(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [copied, setCopied] = useState(false);

  // Sync theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Main Fetch Logic
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [resG, resS] = await Promise.all([
        fetch(buildFetchUrl(MARKETS.GOLD.code)),
        fetch(buildFetchUrl(MARKETS.SILVER.code))
      ]);
      
      if (!resG.ok || !resS.ok) throw new Error('Proxy or API returned error');
      
      const jsonG = await resG.json();
      const jsonS = await resS.json();

      const parseData = (raw) => raw.map(row => ({
        date: row.report_date_as_yyyy_mm_dd.substring(0,10),
        commNet: parseInt(row.comm_positions_long_all) - parseInt(row.comm_positions_short_all),
        commShort: parseInt(row.comm_positions_short_all),
        mmNet: parseInt(row.noncomm_positions_long_all) - parseInt(row.noncomm_positions_short_all),
        oi: parseInt(row.open_interest_all)
      })).reverse();

      const gData = parseData(jsonG);
      const sData = parseData(jsonS);

      setGoldData(gData);
      setSilverData(sData);

      const calcMetrics = (data, target) => {
        if (!data.length) return null;
        const latest = data[data.length - 1];
        const prev = data.length > 1 ? data[data.length - 2] : latest;
        const worst = Math.min(...data.map(d => d.commNet));
        const change = latest.commNet - prev.commNet;
        let progress = ((latest.commNet - worst) / (target - worst)) * 100;
        progress = Math.max(0, Math.min(100, Math.round(progress)));
        
        const stageNum = getStageInfo(change, progress);

        return { latest, prev, worst, change, progress, stageNum };
      };

      setGoldMetrics(calcMetrics(gData, MARKETS.GOLD.target));
      setSilverMetrics(calcMetrics(sData, MARKETS.SILVER.target));
      setLastScan(new Date());

    } catch (err) {
      console.error(err);
      setError('Fetch failed');
      // If primary proxy failed, ideally fallback to PROXY_2 (would implement retry logic here)
    } finally {
      setLoading(false);
    }
  };

  // Run fetch immediately on mount
  useEffect(() => {
    fetchData();
  }, []); // Empty array ensures we only run this once when the website loads

  const currentLogStr = useCallback(() => {
    if (!lastScan || !goldMetrics || !silverMetrics) return '';
    const dateStr = goldData[goldData.length-1].date;
    
    const buildMarketLog = (m, metrics) => `${m.name} (${m.symbol} · ${m.code})
  Comm Net Short  : ${metrics.latest.commNet}  (chg: ${metrics.change > 0 ? '+' : ''}${metrics.change})
  Comm Short Gross: ${metrics.latest.commShort}
  MM Net Long     : ${metrics.latest.mmNet}
  Open Interest   : ${metrics.latest.oi}
  Stage           : ${metrics.stageNum} — ${STAGES[metrics.stageNum].label}
  Progress        : ${metrics.progress}% to target (${m.target})
  Worst recorded  : ${metrics.worst}`;

    return `COT WEEKLY LOG — ${dateStr}\n=====================================\n\n${buildMarketLog(MARKETS.GOLD, goldMetrics)}\n\n${buildMarketLog(MARKETS.SILVER, silverMetrics)}`;
  }, [goldData, goldMetrics, silverMetrics, lastScan]);

  const copyLog = () => {
    navigator.clipboard.writeText(currentLogStr());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const runAiAnalysis = async () => {
    setAiLoading(true);
    setAiText('');
    try {
      // Call our secure Vercel Serverless Function instead of Anthropic directly
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logData: currentLogStr() })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `API Error: ${response.status}`);
      }
      
      setAiText(data.content[0].text);
    } catch (err) {
      setAiText(`[AI ANALYSIS FAILED] ${err.message}\nMake sure your ANTHROPIC_API_KEY is configured in Vercel.`);
    } finally {
      setAiLoading(false);
    }
  };

  // Render Helpers
  const renderMetricCard = (title, value, color, changeVal, invertChange = false) => {
    const isPositive = invertChange ? changeVal < 0 : changeVal > 0;
    const isNegative = invertChange ? changeVal > 0 : changeVal < 0;
    const arrow = isPositive ? '▲' : (isNegative ? '▼' : '−');
    const changeColor = isPositive ? 'var(--gold)' : (isNegative ? 'var(--red)' : 'var(--muted)');

    return (
      <div className="card-base fade-up delay-1" style={{ padding: '20px' }}>
        <div style={{ fontSize: '11px', color: 'var(--muted)', letterSpacing: '0.1em', marginBottom: '8px' }} className="uppercase-wide">
          {title}
        </div>
        <div style={{ fontSize: '28px', fontWeight: 600 }} className="mono">
          <CountUp end={value} color={color} />
        </div>
        {changeVal !== undefined && (
          <div style={{ fontSize: '10px', marginTop: '8px', color: changeColor }} className="uppercase-wide">
            {arrow} {Math.abs(changeVal).toLocaleString()} WOW
          </div>
        )}
      </div>
    );
  };

  const renderMarketDashboard = (name, mConfig, metrics, data) => {
    if (!metrics) return null;
    return (
      <div style={{ marginBottom: '48px' }}>
        <div className="fade-up" style={{ 
          display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px',
          fontSize: '11px', letterSpacing: '0.15em', color: mConfig.accent 
        }}>
          <div style={{ width: '3px', height: '14px', backgroundColor: mConfig.accent }}></div>
          <span className="uppercase-wide">{name} · {mConfig.symbol} · COMEX {mConfig.code}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '16px' }}>
          {renderMetricCard('COMM. NET SHORT', metrics.latest.commNet, 'var(--red)', metrics.change)}
          {renderMetricCard('COMM. SHORTS GROSS', metrics.latest.commShort, 'var(--text)', 
            metrics.latest.commShort - metrics.prev.commShort, true)} // inverted coloring
          {renderMetricCard('MM NET LONG', metrics.latest.mmNet, 'var(--blue)')}
          {renderMetricCard('OPEN INTEREST', metrics.latest.oi, 'var(--text)')}
        </div>

        <div className="card-base fade-up delay-2" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '12px' }} className="uppercase-wide mono">
            <span style={{ color: 'var(--muted)' }}>Progress to target zone</span>
            <span style={{ color: 'var(--gold)' }}>{metrics.progress}% TO TARGET</span>
          </div>
          
          <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--surface2)', borderRadius: '4px', overflow: 'hidden', marginBottom: '12px' }}>
            <div className="progress-stripes" style={{ width: `${metrics.progress}%` }}></div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--muted)' }} className="mono uppercase-wide">
            <span>NOW: {formatNum(metrics.latest.commNet)}</span>
            <span>WORST: {formatNum(metrics.worst)}</span>
            <span>TARGET: {formatNum(mConfig.target)}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderCharts = (name, mConfig, data) => (
    <div style={{ marginBottom: '48px' }} className="fade-up delay-1">
      <h3 style={{ fontSize: '12px', color: mConfig.accent, marginBottom: '16px' }} className="uppercase-wide">
        {name} · 14 WEEK TRENDS
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        
        {/* COMM NET SHORT CHART */}
        <div className="card-base" style={{ padding: '16px', height: '280px' }}>
          <div style={{ fontSize: '10px', color: 'var(--muted)', marginBottom: '16px' }} className="uppercase-wide">Comm Net Short</div>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <XAxis dataKey="date" hide />
              <YAxis tickFormatter={(v) => `${v/1000}k`} width={45} tick={{fill: 'var(--muted)', fontSize: 10, fontFamily: 'Courier Prime'}} />
              <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'var(--border)', fontFamily: 'Courier Prime', fontSize: '12px'}} />
              <ReferenceLine y={mConfig.target} stroke="var(--green)" strokeDasharray="3 3" />
              <Area type="monotone" dataKey="commNet" stroke="var(--gold)" fill="var(--gold)" fillOpacity={0.1} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* MM NET LONG CHART */}
        <div className="card-base" style={{ padding: '16px', height: '280px' }}>
          <div style={{ fontSize: '10px', color: 'var(--muted)', marginBottom: '16px' }} className="uppercase-wide">MM Net Long</div>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <XAxis dataKey="date" hide />
              <YAxis tickFormatter={(v) => `${v/1000}k`} width={45} tick={{fill: 'var(--muted)', fontSize: 10, fontFamily: 'Courier Prime'}} />
              <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'var(--border)', fontFamily: 'Courier Prime', fontSize: '12px'}} />
              <Area type="monotone" dataKey="mmNet" stroke="var(--blue)" fill="var(--blue)" fillOpacity={0.1} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  const renderHistoryTable = (name, mConfig, data) => (
    <div style={{ marginBottom: '40px' }} className="fade-up delay-1">
      <h3 style={{ fontSize: '12px', color: mConfig.accent, marginBottom: '16px' }} className="uppercase-wide">{name} · HISTORY</h3>
      <div className="card-base" style={{ overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Comm Net</th>
              <th>Comm Short</th>
              <th>MM Net</th>
              <th>Open Int</th>
              <th>Chg</th>
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((row, i, arr) => {
              const prev = arr[i+1];
              const chg = prev ? row.commNet - prev.commNet : 0;
              const chgNode = chg > 0 ? <span style={{color: 'var(--gold)'}}>▲ {formatNum(chg)}</span> 
                            : (chg < 0 ? <span style={{color: 'var(--red)'}}>▼ {formatNum(chg)}</span> : '−');
              return (
                <tr key={row.date}>
                  <td style={{color: 'var(--muted)'}}>{row.date}</td>
                  <td style={{color: row.commNet < 0 ? 'var(--red)' : 'var(--text)'}}>{formatNum(row.commNet)}</td>
                  <td>{formatNum(row.commShort)}</td>
                  <td style={{color: row.mmNet > 0 ? 'var(--blue)' : 'var(--text)'}}>{formatNum(row.mmNet)}</td>
                  <td>{formatNum(row.oi)}</td>
                  <td>{chgNode}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Computed Date for nav
  const headerDateStr = lastScan && goldData.length ? goldData[goldData.length-1].date : '-------';
  
  // Calculate next date (just adding 7 days to latest report date for display purposes)
  let nextDateStr = '-------';
  if (lastScan && goldData.length) {
    const d = new Date(goldData[goldData.length-1].date);
    d.setDate(d.getDate() + 7);
    nextDateStr = d.toISOString().substring(0,10);
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* TOP NAV */}
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="pulse-dot"></div>
            <div>
              <h1 style={{ fontSize: '20px', letterSpacing: '0.15em', fontWeight: 700, margin: 0 }}>COT TRACKER</h1>
              <div style={{ fontSize: '10px', color: 'var(--muted)', letterSpacing: '0.1em' }} className="uppercase-wide">CFTC · Legacy Futures · Gold & Silver</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px', fontSize: '11px' }} className="mono">
            <span style={{ color: 'var(--muted)' }}>SNAPSHOT: <span style={{ color: 'var(--text)'}}>{headerDateStr}</span></span>
            <span style={{ color: 'var(--gold)' }}>NEXT: {nextDateStr} · 01:00 IST</span>
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer' }}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* STAGE BANNER */}
        {goldMetrics && (
          <div className="fade-up" style={{ 
            background: `linear-gradient(90deg, ${STAGES[goldMetrics.stageNum].color}20, transparent)`,
            borderLeft: `3px solid ${STAGES[goldMetrics.stageNum].color}`,
            boxShadow: `-8px 0 16px -8px ${STAGES[goldMetrics.stageNum].color}`,
            padding: '16px 24px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ color: STAGES[goldMetrics.stageNum].color, fontWeight: 700, fontSize: '14px', letterSpacing: '0.1em' }} className="uppercase-wide">
                STAGE {goldMetrics.stageNum}: {STAGES[goldMetrics.stageNum].label}
              </div>
              <div style={{ background: 'var(--surface2)', padding: '4px 8px', borderRadius: '2px', fontSize: '10px', border: '1px solid var(--border)' }} className="uppercase-wide">
                1 WK <span style={{color: 'var(--muted)'}}>IN STAGE</span>
              </div>
            </div>
            <div style={{ color: 'var(--text)', fontSize: '11px', letterSpacing: '0.05em' }}>
              {STAGES[goldMetrics.stageNum].hint}
            </div>
          </div>
        )}

        {/* TOOLBAR */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-primary" onClick={fetchData} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
              {loading ? 'Scanning...' : 'Scan Latest COT Data'}
            </button>
            <button className="btn-outline" onClick={copyLog} disabled={!lastScan}>
              {copied ? <Check size={16} color="var(--green)" /> : <Copy size={16} />}
              {copied ? 'Copied!' : 'Copy Weekly Log'}
            </button>
          </div>
          <div>
            {error ? (
              <div onClick={fetchData} style={{ color: 'var(--red)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }} className="uppercase-wide">
                <AlertTriangle size={14} /> {error} — Retry
              </div>
            ) : lastScan ? (
              <div style={{ color: 'var(--green)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }} className="uppercase-wide">
                <Check size={14} /> LIVE
              </div>
            ) : null}
          </div>
        </div>

        {/* TABS */}
        <div className="tabs-container">
          {['Dashboard', 'Charts', 'History', 'Stages'].map(t => (
            <div 
              key={t}
              className={`tab ${activeTab === t ? 'active' : ''}`}
              onClick={() => setActiveTab(t)}
            >
              {t}
            </div>
          ))}
        </div>

        {/* MAIN CONTENT AREA */}
        <main style={{ minHeight: '500px', paddingTop: '24px' }}>
          
          {!lastScan && !loading && !error && (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)', fontSize: '13px' }} className="mono fade-up delay-1">
              No data loaded. Click Scan to begin.
            </div>
          )}

          {lastScan && activeTab === 'Dashboard' && (
            <div>
              {renderMarketDashboard('GOLD', MARKETS.GOLD, goldMetrics, goldData)}
              {renderMarketDashboard('SILVER', MARKETS.SILVER, silverMetrics, silverData)}
              
              {/* AI ANALYSIS PANEL */}
              <div className="card-base fade-up delay-3" style={{ background: '#0a0a0a' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className="pulse-dot"></div>
                    <div className="uppercase-wide" style={{ fontSize: '12px', color: 'var(--gold)' }}>AI ANALYSIS</div>
                  </div>
                  <button onClick={runAiAnalysis} disabled={aiLoading} className="btn-outline" style={{ fontSize: '10px', padding: '4px 12px' }}>
                    {aiLoading ? 'ANALYZING...' : 'RUN AI ANALYSIS'}
                  </button>
                </div>
                <div style={{ padding: '20px', minHeight: '120px' }} className="mono">
                  {aiLoading ? (
                    <div className="shimmer" style={{ height: '80px', borderRadius: '4px' }}></div>
                  ) : aiText ? (
                    <div style={{ fontSize: '13px', color: '#C8C0B0', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                      {aiText}
                    </div>
                  ) : (
                    <div style={{ color: 'var(--muted)', fontSize: '12px' }}>Ready for analysis.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {lastScan && activeTab === 'Charts' && (
            <div>
              {renderCharts('GOLD', MARKETS.GOLD, goldData)}
              {renderCharts('SILVER', MARKETS.SILVER, silverData)}
            </div>
          )}

          {lastScan && activeTab === 'History' && (
            <div>
              {renderHistoryTable('GOLD', MARKETS.GOLD, goldData)}
              {renderHistoryTable('SILVER', MARKETS.SILVER, silverData)}
            </div>
          )}

          {lastScan && activeTab === 'Stages' && (
            <div className="fade-up delay-1">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '32px' }}>
                {[1, 2, 3, 4].map(s => (
                  <div key={s} className="card-base" style={{ borderLeft: `4px solid ${STAGES[s].color}`, padding: '24px' }}>
                    <div style={{ color: STAGES[s].color, fontSize: '12px', marginBottom: '12px' }} className="uppercase-wide">
                      STAGE {s} — {STAGES[s].label}
                    </div>
                    <div style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--text)', marginBottom: '16px' }}>
                      {s === 1 && "Commercial traders aggressively adding shorts. Price may continue falling. Net short expanding week over week."}
                      {s === 2 && "First week commercials reduce net short. Minor improvement — may be noise but warrants attention. Begin building a watchlist."}
                      {s === 3 && "Sustained multi-week reduction in commercial shorts. Banks covering into weakness. Institutional accumulation ahead of major rallies."}
                      {s === 4 && "Commercial net short at or near historical target. Highest-probability long entry window. Price likely near cyclical low."}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--gold)' }} className="uppercase-wide">
                      ACTION: {
                        s === 1 ? "Do NOT buy. Watch and wait." :
                        s === 2 ? "Prepare buy list. No entry yet." :
                        s === 3 ? "Seek entry on daily pullbacks." :
                        "High-conviction long setup active."
                      }
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="card-base" style={{ padding: '24px' }}>
                <div style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '16px' }} className="uppercase-wide">Raw Output</div>
                <pre className="mono" style={{ fontSize: '13px', color: '#C8C0B0', overflowX: 'auto' }}>
                  {currentLogStr()}
                </pre>
              </div>
            </div>
          )}

        </main>

        {/* BOTTOM LEGEND */}
        <footer style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)', fontSize: '10px', color: 'var(--muted)', textAlign: 'center', letterSpacing: '0.1em' }} className="uppercase-wide">
          <span style={{ color: 'var(--gold)' }}>▲ AMBER = BANKS COVERING (BULLISH)</span>
          &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          <span style={{ color: 'var(--red)' }}>▼ RED = BANKS ADDING SHORTS (BEARISH)</span>
        </footer>

      </div>
    </>
  );
}
