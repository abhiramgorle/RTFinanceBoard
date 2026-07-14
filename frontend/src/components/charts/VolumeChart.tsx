import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { PricePoint } from '../../types';

interface VolumeChartProps {
  data: PricePoint[];
  width?: number;
  height?: number;
}

const MARGIN = { top: 8, right: 12, bottom: 28, left: 64 };

export function VolumeChart({ data, width = 700, height = 100 }: VolumeChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const innerW = width - MARGIN.left - MARGIN.right;
    const innerH = height - MARGIN.top - MARGIN.bottom;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    svg.selectAll('*').remove();
    const g = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    const xScale = d3.scaleTime()
      .domain(d3.extent(data, d => new Date(d.timestamp)) as [Date, Date])
      .range([0, innerW]);

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.volume) as number])
      .range([innerH, 0]);

    const barW = Math.max(1, innerW / data.length - 1);

    g.selectAll<SVGRectElement, PricePoint>('rect')
      .data(data)
      .join('rect')
      .attr('x', d => xScale(new Date(d.timestamp)) - barW / 2)
      .attr('y', d => yScale(d.volume))
      .attr('width', barW)
      .attr('height', d => innerH - yScale(d.volume))
      .attr('fill', (d, i) =>
        i > 0 && d.close > data[i - 1].close ? '#22c55e44' : '#ef444444'
      )
      .attr('rx', 1);

    // X axis
    g.append('g').attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(d => d3.timeFormat('%H:%M')(d as Date)))
      .selectAll('text').attr('fill', '#64748b').attr('font-size', 10);

    // Y axis
    g.append('g')
      .call(d3.axisLeft(yScale).ticks(3).tickFormat(d => `${(+d / 1000).toFixed(0)}K`))
      .selectAll('text').attr('fill', '#64748b').attr('font-size', 10);
  }, [data, width, height]);

  return <svg ref={svgRef} className="w-full" />;
}
