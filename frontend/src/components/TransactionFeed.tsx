import { useQuery, useSubscription } from '@apollo/client';
import { useRef, useEffect, useState } from 'react';
import { GET_TRANSACTIONS } from '../graphql/queries';
import { NEW_TRANSACTION_SUBSCRIPTION } from '../graphql/subscriptions';
import type { Transaction } from '../types';

const STATUS_COLORS = {
  COMPLETED: 'text-green-400 bg-green-900/30',
  PENDING: 'text-yellow-400 bg-yellow-900/30',
  FAILED: 'text-red-400 bg-red-900/30',
};

function TxRow({ tx, isNew }: { tx: Transaction; isNew: boolean }) {
  const [flash, setFlash] = useState(isNew);

  useEffect(() => {
    if (isNew) {
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 800);
      return () => clearTimeout(t);
    }
  }, [isNew]);

  return (
    <div className={`flex items-center gap-3 py-2.5 px-3 border-b border-slate-800 transition-colors duration-700 ${flash ? 'bg-blue-900/20' : 'hover:bg-slate-800/40'}`}>
      <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${tx.type === 'BUY' ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'}`}>
        {tx.type}
      </span>
      <span className="text-white font-mono text-sm font-medium w-20 shrink-0">{tx.symbol}</span>
      <span className="text-slate-400 text-xs flex-1">
        {tx.quantity.toFixed(2)} @ ${tx.price.toFixed(4)}
      </span>
      <span className="text-slate-200 text-sm font-medium">
        ${tx.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${STATUS_COLORS[tx.status]}`}>
        {tx.status}
      </span>
      <span className="text-slate-600 text-xs w-16 text-right shrink-0">
        {new Date(tx.timestamp).toLocaleTimeString()}
      </span>
    </div>
  );
}

export function TransactionFeed() {
  const { data: initial } = useQuery<{ transactions: Transaction[] }>(GET_TRANSACTIONS, {
    variables: { limit: 20 },
  });
  const { data: liveTx } = useSubscription<{ newTransaction: Transaction }>(NEW_TRANSACTION_SUBSCRIPTION);

  const [txList, setTxList] = useState<Transaction[]>([]);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const MAX_DISPLAY = 30;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initial?.transactions) {
      setTxList(initial.transactions.slice(0, MAX_DISPLAY));
    }
  }, [initial]);

  useEffect(() => {
    if (liveTx?.newTransaction) {
      const tx = liveTx.newTransaction;
      setTxList(prev => [tx, ...prev].slice(0, MAX_DISPLAY));
      setNewIds(prev => new Set([...prev, tx.id]));
      setTimeout(() => setNewIds(prev => {
        const next = new Set(prev);
        next.delete(tx.id);
        return next;
      }), 1000);
    }
  }, [liveTx]);

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <h2 className="text-white font-semibold text-sm">Live Transaction Feed</h2>
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-green-400 text-xs font-medium">LIVE</span>
        </div>
      </div>
      {/* Header */}
      <div className="flex items-center gap-3 py-2 px-3 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-800">
        <span className="w-10">Type</span>
        <span className="w-20">Symbol</span>
        <span className="flex-1">Details</span>
        <span>Total</span>
        <span className="w-16">Status</span>
        <span className="w-16 text-right">Time</span>
      </div>
      <div ref={containerRef} className="max-h-72 overflow-y-auto">
        {txList.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-sm">Waiting for transactions...</div>
        ) : (
          txList.map(tx => (
            <TxRow key={tx.id} tx={tx} isNew={newIds.has(tx.id)} />
          ))
        )}
      </div>
    </div>
  );
}
