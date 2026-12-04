import React from 'react';
export const StatusBadge = ({ status }) => {
    let badgeClass = 'badge-neutral';
    switch (status.toUpperCase()) {
        case 'PRESENT':
        case 'APPROVED':
        case 'ACTIVE':
        case 'OPEN':
            badgeClass = 'badge-success';
            break;
        case 'LATE':
        case 'UNDER_REVIEW':
        case 'SUBMITTED':
        case 'SCHEDULED':
            badgeClass = 'badge-warning';
            break;
        case 'ABSENT':
        case 'REJECTED':
            badgeClass = 'badge-danger';
            break;
        case 'EXCUSED':
        case 'REOPENED':
        case 'CLOSED':
            badgeClass = 'badge-info';
            break;
        default:
            badgeClass = 'badge-neutral';
    }
    return (<span className={`badge ${badgeClass}`}>
      {status.replace(/_/g, ' ')}
    </span>);
};
