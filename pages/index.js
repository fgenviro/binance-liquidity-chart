import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const BPS_LEVELS = [
  { key: "10bps", label: "10 bps", color: "#8884d8" },
  { key: "25bps", label: "25 bps", color: "#82ca9d" },
  { key: "50bps", label: "50 bps", color: "#ffc658" },
  { key: "1pct", label: "100 bps", color: "#ff7300" },
  { key: "2pct", label: "200 bps", color: "#d63384" },
  ];

function formatDollar(value) {
    if (value >= 1e6) return "$" + (value / 1e6).toFixed(1) + "M";
    if (value >= 1e3) return "$" + (value / 1e3).toFixed(0) + "K";
    return "$" + value.toFixed(0);
}

export default function Home() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

  useEffect(() => {
        async function fetchData() {
                const { data: rows, error } = await supabase
                  .from("binance_hourly_liquidity")
                  .select("*")
                  .order("timestamp", { ascending: true });

          if (error) {
                    console.error("Error fetching data:", error);
                    setLoading(false);
                    return;
          }

          const chartData = rows.map((row) => {
                    const entry = {
                                timestamp: new Date(row.timestamp).toLocaleString("en-US", {
                                              month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
                                }),
                                rawTime: new Date(row.timestamp).getTime(),
                    };
                    BPS_LEVELS.forEach(({ key }) => {
                                const bid = parseFloat(row["bid_liquidity_" + key]) || 0;
                                const ask = parseFloat(row["ask_liquidity_" + key]) || 0;
                                entry[key] = bid + ask;
                    });
                    return entry;
          });

          setData(chartData);
                setLoading(false);
        }
        fetchData();
  }, []);

  return (
        <div style={{ padding: "20px", fontFamily: "system-ui, sans-serif", background: "#0a0a0a", minHeight: "100vh", color: "#fff" }}>
      <h1 style={{ fontSize: "24px", marginBottom: "8px" }}>Binance Hourly Liquidity</h1>
      <p style={{ color: "#888", marginBottom: "24px" }}>Total liquidity (bid + ask) at each BPS depth over time</p>
{loading ? (
          <p>Loading data...</p>
        ) : (
          <ResponsiveContainer width="100%" height={500}>
            <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis
              dataKey="timestamp"
              stroke="#888"
              tick={{ fontSize: 11 }}
              interval="preserveStartEnd"
            />
                            <YAxis stroke="#888" tickFormatter={formatDollar} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: "8px" }}
              labelStyle={{ color: "#fff" }}
              formatter={(value) => [formatDollar(value), ""]}
            />
            <Legend />
            {BPS_LEVELS.map(({ key, label, color }) => (
                            <Line
                                            key={key}
                             type="monotone"
                             dataKey={key}
                             name={label}
                             stroke={color}
                             strokeWidth={2}
                             dot={false}
                             connectNulls
                           />
                                           ))}
</LineChart>
  </ResponsiveContainer>
      )}
</div>
  );
}
