export function getSampleCsvContent(): string {
  const headers = [
    'account_id',
    'signup_date',
    'industry_segment',
    'acquisition_channel',
    'plan_tier',
    'monthly_spend_usd',
    'team_seats',
    'onboarding_days',
    'support_tickets_30d',
    'feature_adoption_pct',
    'nps_score',
    'churned_90d',
  ];

  const rows: (string | number)[][] = [
    ['ACC-1001', '2025-01-08', 'FinTech', 'Organic Search', 'Growth', 490, 12, 5, 1, 78.4, 9, 0],
    ['ACC-1002', '2025-01-12', 'E-Commerce', 'Paid LinkedIn', 'Starter', 149, 4, 11, 3, 52.1, 7, 0],
    ['ACC-1003', '2025-01-19', 'HealthTech', 'Partner Referral', 'Enterprise', 1850, 42, 4, 0, 91.2, 10, 0],
    ['ACC-1004', '2025-01-24', 'EdTech', 'Outbound Sales', 'Starter', 149, 3, 19, 6, 28.5, 4, 1],
    ['ACC-1005', '2025-02-02', 'Logistics', 'Organic Search', 'Growth', 520, 14, 7, 2, 74.0, 8, 0],
    ['ACC-1006', '2025-02-06', 'FinTech', 'Paid Search', 'Starter', 179, 5, 14, 5, 39.2, 5, 1],
    ['ACC-1007', '2025-02-11', 'Retail SaaS', 'Webinar', 'Growth', 490, 11, 6, 1, 82.6, 9, 0],
    ['ACC-1008', '2025-02-17', 'E-Commerce', 'Paid LinkedIn', 'Starter', 149, 2, 22, 7, 21.0, 3, 1],
    ['ACC-1009', '2025-02-23', 'Manufacturing', 'Partner Referral', 'Enterprise', 2100, 55, 6, 1, 88.9, 9, 0],
    ['ACC-1010', '2025-03-01', 'EdTech', 'Organic Search', 'Starter', '', 4, 12, 2, 61.3, 7, 0],
    ['ACC-1011', '2025-03-05', 'FinTech', 'Outbound Sales', 'Growth', 540, 16, 8, 2, 76.8, '', 0],
    ['ACC-1012', '2025-03-11', 'HealthTech', 'Paid Search', 'Growth', 490, 10, 15, 4, 46.7, 6, 1],
    ['ACC-1013', '2025-03-18', 'E-Commerce', 'Webinar', 'Growth', 510, 13, 7, 1, 80.1, 8, 0],
    ['ACC-1014', '2025-03-22', 'Logistics', 'Paid LinkedIn', 'Starter', 149, 3, 18, 5, 33.4, 5, 1],
    ['ACC-1015', '2025-03-29', 'FinTech', 'Partner Referral', 'Enterprise', 1950, 48, 3, 0, 94.5, 10, 0],
    ['ACC-1016', '2025-04-04', 'Retail SaaS', 'Organic Search', 'Starter', 149, 5, 9, 2, 67.2, 8, 0],
    ['ACC-1017', '2025-04-09', 'EdTech', 'Paid Search', 'Starter', 149, 2, 25, 8, 18.9, 2, 1],
    ['ACC-1018', '2025-04-14', 'Manufacturing', 'Outbound Sales', 'Growth', 560, 18, 8, 1, 79.5, 8, 0],
    ['ACC-1019', '2025-04-20', 'E-Commerce', 'Organic Search', 'Growth', 490, 12, '', 2, 71.8, 8, 0],
    ['ACC-1020', '2025-04-26', 'HealthTech', 'Webinar', 'Enterprise', 2400, 60, 5, 1, 90.4, 9, 0],
    ['ACC-1021', '2025-05-03', 'FinTech', 'Paid LinkedIn', 'Growth', 490, 9, 13, 4, 49.0, 6, 1],
    ['ACC-1022', '2025-05-09', 'Logistics', 'Organic Search', 'Starter', 165, 6, 8, 1, 69.5, 8, 0],
    ['ACC-1023', '2025-05-15', 'Retail SaaS', 'Paid Search', 'Starter', 149, 3, 21, 6, 26.8, 4, 1],
    ['ACC-1024', '2025-05-21', 'E-Commerce', 'Partner Referral', 'Growth', 530, 15, 5, 0, 85.3, 9, 0],
    ['ACC-1025', '2025-05-28', 'FinTech', 'Outbound Sales', 'Enterprise', 7800, 140, 4, 1, 96.1, 10, 0],
    ['ACC-1026', '2025-06-04', 'EdTech', 'Webinar', 'Starter', 149, 4, 10, 2, 64.0, 7, 0],
    ['ACC-1027', '2025-06-10', 'HealthTech', 'Paid LinkedIn', 'Growth', 490, 11, 16, 5, 42.1, 5, 1],
    ['ACC-1028', '2025-06-16', 'Manufacturing', 'Organic Search', 'Growth', 510, 14, 7, 1, 77.2, 8, 0],
    ['ACC-1029', '2025-06-22', 'Logistics', 'Paid Search', 'Starter', 149, 2, 24, 9, 19.4, 3, 1],
    ['ACC-1030', '2025-06-29', 'Retail SaaS', 'Partner Referral', 'Enterprise', 1890, 45, 5, 0, 92.0, 10, 0],
    ['ACC-1031', '2025-07-05', 'E-Commerce', 'Organic Search', 'Starter', 149, 5, 9, 1, 68.9, 8, 0],
    ['ACC-1032', '2025-07-11', 'FinTech', 'Paid LinkedIn', 'Growth', 490, 10, 14, 4, 51.3, 6, 1],
    ['ACC-1033', '2025-07-17', 'EdTech', 'Outbound Sales', 'Growth', 520, 15, 6, 1, 81.4, 9, 0],
    ['ACC-1034', '2025-07-23', 'HealthTech', 'Organic Search', 'Starter', '', 4, 11, 2, 62.7, 7, 0],
    ['ACC-1035', '2025-07-30', 'Manufacturing', 'Paid Search', 'Starter', 149, 3, 20, 6, 30.2, 4, 1],
    ['ACC-1036', '2025-08-05', 'Logistics', 'Webinar', 'Growth', 490, 13, 6, 1, 83.7, 9, 0],
    ['ACC-1037', '2025-08-12', 'FinTech', 'Partner Referral', 'Enterprise', 2250, 52, 4, 0, 93.8, 10, 0],
    ['ACC-1038', '2025-08-18', 'Retail SaaS', 'Paid LinkedIn', 'Starter', 149, 3, 17, 5, 35.6, 5, 1],
    ['ACC-1039', '2025-08-24', 'E-Commerce', 'Outbound Sales', 'Growth', 550, 17, 7, 1, 79.1, '', 0],
    ['ACC-1040', '2025-08-31', 'EdTech', 'Organic Search', 'Starter', 169, 5, 10, 2, 66.4, 8, 0],
    ['ACC-1041', '2025-09-06', 'HealthTech', 'Paid Search', 'Growth', 490, 12, 15, 4, 47.5, 6, 1],
    ['ACC-1042', '2025-09-12', 'Manufacturing', 'Partner Referral', 'Enterprise', 2050, 49, 5, 1, 89.2, 9, 0],
    ['ACC-1043', '2025-09-19', 'Logistics', 'Organic Search', 'Growth', 490, 11, 8, 2, 73.1, 8, 0],
    ['ACC-1044', '2025-09-25', 'FinTech', 'Webinar', 'Starter', 149, 3, 23, 7, 24.3, 3, 1],
    ['ACC-1045', '2025-10-02', 'Retail SaaS', 'Organic Search', 'Growth', 515, 14, 6, 1, 84.0, 9, 0],
    ['ACC-1046', '2025-10-08', 'E-Commerce', 'Paid LinkedIn', 'Starter', 149, 4, 13, 4, 44.8, 6, 1],
    ['ACC-1047', '2025-10-14', 'EdTech', 'Partner Referral', 'Growth', 490, 12, 7, 1, 76.5, 8, 0],
    ['ACC-1048', '2025-10-20', 'HealthTech', 'Outbound Sales', 'Enterprise', 2300, 58, 4, 0, 91.8, 10, 0],
    ['ACC-1049', '2025-10-27', 'FinTech', 'Paid Search', 'Starter', 149, 2, 27, 11, 16.5, 2, 1],
    ['ACC-1050', '2025-11-03', 'Manufacturing', 'Organic Search', 'Growth', 535, 16, 6, 1, 80.7, 9, 0],
    // Intentional duplicate row to demonstrate duplicate detection
    ['ACC-1005', '2025-02-02', 'Logistics', 'Organic Search', 'Growth', 520, 14, 7, 2, 74.0, 8, 0],
  ];

  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((cell) => {
          const s = String(cell);
          return s.includes(',') ? `"${s}"` : s;
        })
        .join(',')
    ),
  ];

  return lines.join('\n');
}

export function triggerSampleCsvDownload(): void {
  const csv = getSampleCsvContent();
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'venture_growth_customer_metrics.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
