/** @fileoverview SVG circular progress ring */
import { useEffect, useState } from 'react';

export default function CircularProgress({ value = 0, size = 140, color = 'var(--primary)', label = '' }) {
  const [displayed, setDisplayed] = useState(0);
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayed / 100) * circumference;

  useEffect(() => {
    let frame;
    const start = performance.now();
    const animate = (now) => {
      const progress = Math.min((now - start) / 1400, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * value));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <div className="circular-progress" style={{ width: size, height: size }} aria-label={`${label}: ${value}%`}>
      <svg width={size} height={size}>
        <circle className="progress-track" cx={size / 2} cy={size / 2} r={radius} />
        <circle
          className="progress-fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="value" style={{ color }}>
        <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{displayed}</div>
        <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: 2 }}>/ 100</div>
      </div>
    </div>
  );
}
