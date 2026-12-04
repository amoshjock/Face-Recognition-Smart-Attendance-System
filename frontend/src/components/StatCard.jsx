import React from 'react';
export const StatCard = ({ label, value, icon: Icon, subtext }) => {
    return (<div className="stat-card">
      <div className="stat-icon-wrapper">
        <Icon size={24}/>
      </div>
      <div className="stat-content">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtext && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtext}</div>}
      </div>
    </div>);
};
