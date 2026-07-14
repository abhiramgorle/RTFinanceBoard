import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { CategoryAllocation } from '../../types';

interface AllocationChartProps {
  data: CategoryAllocation[];
  width?: number;
  height?: number;
}

const COLORS: Record<string, string> = {
  STOCK: '#3b82f6',
  ETF: '#8b5cf6',
  CRYPTO: '#f59e0b',
  FOREX: '#06b6d4',
  COMMODITY: '#10b981',
};

export function AllocationChart({ data, width = 260, height = 260 }: AllocationChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const radius = Math.min(width, height) / 2;
    const innerRadius = radius * 0.55;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    svg.selectAll('*').remove();
    const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);

    const pie = d3.pie<CategoryAllocation>()
      .value(d => d.percentage)
      .sort(null)
      .padAngle(0.03);

    const arc = d3.arc<d3.PieArcDatum<CategoryAllocation>>()
      .innerRadius(innerRadius)
      .outerRadius(radius - 4)
      .cornerRadius(4);

    const hoverArc = d3.arc<d3.PieArcDatum<CategoryAllocation>>()
      .innerRadius(innerRadius)
      .outerRadius(radius + 4)
      .cornerRadius(4);

    const arcs = pie(data);

    // Draw slices
    const paths = g.selectAll<SVGPathElement, d3.PieArcDatum<CategoryAllocation>>('path')
      .data(arcs)
      .join('path')
      .attr('d', arc)
      .attr('fill', d => COLORS[d.data.category] || '#64748b')
      .attr('opacity', 0.9)
      .style('cursor', 'pointer');

    paths.on('mouseenter', function (_, d) {
      d3.select(this)
        .transition().duration(150)
        .attr('d', hoverArc as unknown as string)
        .attr('opacity', 1);
      // Update center text
      g.select('.center-label').text(d.data.category);
      g.select('.center-value').text(`${d.data.percentage.toFixed(1)}%`);
      g.select('.center-count').text(`${d.data.assetCount} assets`);
    });

    paths.on('mouseleave', function () {
      d3.select(this)
        .transition().duration(150)
        .attr('d', arc as unknown as string)
        .attr('opacity', 0.9);
      g.select('.center-label').text('Portfolio');
      g.select('.center-value').text('Allocation');
      g.select('.center-count').text('');
    });

    // Animate entry
    paths.attr('opacity', 0)
      .transition().duration(600).ease(d3.easeCubicOut)
      .attr('opacity', 0.9);

    // Center text
    g.append('text').attr('class', 'center-label')
      .attr('text-anchor', 'middle').attr('dy', '-0.5em')
      .attr('fill', '#94a3b8').attr('font-size', 13)
      .text('Portfolio');

    g.append('text').attr('class', 'center-value')
      .attr('text-anchor', 'middle').attr('dy', '1em')
      .attr('fill', '#f1f5f9').attr('font-size', 15).attr('font-weight', 'bold')
      .text('Allocation');

    g.append('text').attr('class', 'center-count')
      .attr('text-anchor', 'middle').attr('dy', '2.4em')
      .attr('fill', '#64748b').attr('font-size', 11)
      .text('');
  }, [data, width, height]);

  return (
    <div className="flex flex-col items-center gap-3">
      <svg ref={svgRef} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
        {data.map(d => (
          <div key={d.category} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[d.category] }} />
            <span className="text-slate-400">{d.category}</span>
            <span className="text-slate-200 font-medium ml-auto">{d.percentage.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
