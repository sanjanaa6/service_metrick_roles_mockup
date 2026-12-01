// ECharts data points remain largely the same structure
export interface ChartDataInput {
  name: string; 
  [key: string]: string | number; 
}

// Configuration for a single line or bar series
export interface ChartSeries {
  dataKey: string; // The key used in the data array (e.g., 'Sales', 'Organic')
  color: string; // Series color
  // ECharts requires a 'type' property defined in the option, but we keep it here
  // to help configure the wrapper component.
  type: 'line' | 'bar'; 
}

// Specific type for Pie Chart data
// The index signature from the previous steps is still needed here for flexibility.
export interface PieChartData {
    name: string; 
    value: number; 
    color: string; 
    [key: string]: string | number;
}