import { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import type { PricePoint } from '../../types';

interface PriceChartProps {
  data: PricePoint[];
  symbol: string;
  width?: number;
  height?: number;
}

const MARGIN = { top: 16, right: 12, bottom: 32, left: 64 };

export function PriceChart({ data, symbol, width = 700, height = 240 }: PriceChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const initialized = useRef(false);

  const innerW = width - MARGIN.left - MARGIN.right;
  const innerH = height - MARGIN.top - MARGIN.bottom;

  const draw = useCallback(() => {
    if (!svgRef.current || data.length < 2) return;
    const svg = d3.select(svgRef.current);

    // Only build DOM structure once
    if (!initialized.current) {
      svg.selectAll('*').remove();
      svg
        .attr('width', width)
        .attr('height', height)
        .attr('class', 'price-chart');

      const defs = svg.append('defs');

      // Clip path so line doesn't overflow axes
      defs.append('clipPath')
        .attr('id', `clip-${symbol}`)
        .append('rect')
        .attr('width', innerW)
        .attr('height', innerH + 4)
        .attr('x', 0)
        .attr('y', -4);

      // Gradient fill
      const grad = defs.append('linearGradient')
        .attr('id', `grad-${symbol}`)
        .attr('gradientUnits', 'userSpaceOnUse')
        .attr('x1', 0).attr('y1', 0)
        .attr('x2', 0).attr('y2', innerH);
      grad.append('stop').attr('class', 'grad-stop-top').attr('offset', '0%').attr('stop-opacity', 0.4);
      grad.append('stop').attr('class', 'grad-stop-bot').attr('offset', '100%').attr('stop-opacity', 0.02);

      const g = svg.append('g')
        .attr('class', 'main-group')
        .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

      g.append('g').attr('class', 'grid-lines');
      g.append('path').attr('class', 'area-path').attr('clip-path', `url(#clip-${symbol})`);
      g.append('path').attr('class', 'line-path').attr('clip-path', `url(#clip-${symbol})`).attr('fill', 'none').attr('stroke-width', 2);
      g.append('g').attr('class', 'x-axis').attr('transform', `translate(0,${innerH})`);
      g.append('g').attr('class', 'y-axis');

      // Crosshair
      const crosshair = g.append('g').attr('class', 'crosshair').style('display', 'none');
      crosshair.append('line').attr('class', 'ch-x').attr('y1', 0).attr('y2', innerH).attr('stroke', '#475569').attr('stroke-dasharray', '3,3');
      crosshair.append('line').attr('class', 'ch-y').attr('x1', 0).attr('x2', innerW).attr('stroke', '#475569').attr('stroke-dasharray', '3,3');
      crosshair.append('circle').attr('r', 4).attr('fill', 'white');

      // Tooltip
      const tooltip = g.append('g').attr('class', 'tooltip-group').style('display', 'none');
      tooltip.append('rect').attr('class', 'tt-bg').attr('rx', 4).attr('fill', '#1e293b').attr('stroke', '#334155').attr('width', 130).attr('height', 60);
      tooltip.append('text').attr('class', 'tt-price').attr('x', 8).attr('y', 18).attr('fill', '#f1f5f9').attr('font-size', 12).attr('font-weight', 'bold');
      tooltip.append('text').attr('class', 'tt-time').attr('x', 8).attr('y', 34).attr('fill', '#94a3b8').attr('font-size', 11);
      tooltip.append('text').attr('class', 'tt-vol').attr('x', 8).attr('y', 50).attr('fill', '#94a3b8').attr('font-size', 11);

      // Overlay for mouse events
      g.append('rect')
        .attr('class', 'overlay')
        .attr('width', innerW)
        .attr('height', innerH)
        .attr('fill', 'transparent');

      initialized.current = true;
    }

    const svg2 = d3.select(svgRef.current);
    const g = svg2.select<SVGGElement>('.main-group');

    const isPositive = data[data.length - 1].close >= data[0].close;
    const color = isPositive ? '#22c55e' : '#ef4444';

    // Update gradient colors
    svg2.select('.grad-stop-top').attr('stop-color', color);
    svg2.select('.grad-stop-bot').attr('stop-color', color);

    // Scales
    const xScale = d3.scaleTime()
      .domain(d3.extent(data, d => new Date(d.timestamp)) as [Date, Date])
      .range([0, innerW]);

    const yExtent = d3.extent(data, d => d.close) as [number, number];
    const yPad = (yExtent[1] - yExtent[0]) * 0.1 || yExtent[0] * 0.005;
    const yScale = d3.scaleLinear()
      .domain([yExtent[0] - yPad, yExtent[1] + yPad])
      .range([innerH, 0]);

    // Grid lines
    g.select('.grid-lines')
      .call(
        (sel) => sel.selectAll<SVGLineElement, number>('line')
          .data(yScale.ticks(5))
          .join('line')
          .attr('x1', 0).attr('x2', innerW)
          .attr('y1', d => yScale(d)).attr('y2', d => yScale(d))
          .attr('stroke', '#1e293b')
          .attr('stroke-width', 1)
      );

    // Area path
    const area = d3.area<PricePoint>()
      .x(d => xScale(new Date(d.timestamp)))
      .y0(innerH).y1(d => yScale(d.close))
      .curve(d3.curveMonotoneX);

    g.select<SVGPathElement>('.area-path')
      .datum(data)
      .transition().duration(200).ease(d3.easeLinear)
      .attr('fill', `url(#grad-${symbol})`)
      .attr('d', (d: PricePoint[]) => area(d) ?? '');

    // Line path
    const line = d3.line<PricePoint>()
      .x(d => xScale(new Date(d.timestamp)))
      .y(d => yScale(d.close))
      .curve(d3.curveMonotoneX);

    g.select<SVGPathElement>('.line-path')
      .datum(data)
      .transition().duration(200).ease(d3.easeLinear)
      .attr('stroke', color)
      .attr('d', (d: PricePoint[]) => line(d) ?? '');

    // Axes
    g.select<SVGGElement>('.x-axis')
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(d => d3.timeFormat('%H:%M')(d as Date)))
      .selectAll('text').attr('fill', '#64748b').attr('font-size', 11);
    g.select('.x-axis path, .x-axis line').attr('stroke', '#334155');

    g.select<SVGGElement>('.y-axis')
      .call(d3.axisLeft(yScale).ticks(5).tickFormat(d => `$${(+d).toFixed(2)}`))
      .selectAll('text').attr('fill', '#64748b').attr('font-size', 11);
    g.select('.y-axis path, .y-axis line').attr('stroke', '#334155');

    // Mouse interaction
    const bisect = d3.bisector<PricePoint, Date>(d => new Date(d.timestamp)).left;

    g.select('.overlay')
      .on('mousemove', (event: MouseEvent) => {
        const [mx] = d3.pointer(event);
        const x0 = xScale.invert(mx);
        const i = bisect(data, x0, 1);
        const d = i < data.length ? data[i] : data[data.length - 1];
        if (!d) return;

        const cx = xScale(new Date(d.timestamp));
        const cy = yScale(d.close);

        g.select('.crosshair').style('display', null)
          .select('.ch-x').attr('x1', cx).attr('x2', cx);
        g.select('.ch-y').attr('y1', cy).attr('y2', cy);
        g.select('.crosshair circle').attr('cx', cx).attr('cy', cy).attr('fill', color);

        const tooltipX = cx > innerW * 0.7 ? cx - 140 : cx + 12;
        const tooltipY = cy > innerH * 0.6 ? cy - 65 : cy + 8;
        g.select('.tooltip-group').style('display', null).attr('transform', `translate(${tooltipX},${tooltipY})`);
        g.select('.tt-price').text(`$${d.close.toFixed(4)}`).attr('fill', color);
        g.select('.tt-time').text(d3.timeFormat('%H:%M:%S')(new Date(d.timestamp)));
        g.select('.tt-vol').text(`Vol: ${(d.volume / 1000).toFixed(0)}K`);
      })
      .on('mouseleave', () => {
        g.select('.crosshair').style('display', 'none');
        g.select('.tooltip-group').style('display', 'none');
      });
  }, [data, symbol, width, height, innerW, innerH]);

  useEffect(() => {
    initialized.current = false;
    draw();
  }, [symbol]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <svg
      ref={svgRef}
      className="w-full"
      style={{ background: 'transparent' }}
    />
  );
}
