import React from 'react';
import { FileSpreadsheet, BookOpen } from 'lucide-react';
import {
  Expenditure,
  LedgerBaseline,
  Product,
  SaleRecord,
  StockMovement,
  UserRole,
} from '../types';
import { FinancialReports } from './FinancialReports';
import { LedgerReport } from './LedgerReport';

interface ReportsSectionProps {
  sales: SaleRecord[];
  expenditures: Expenditure[];
  products: Product[];
  stockMovements: StockMovement[];
  ledgerBaseline: LedgerBaseline | null;
  currentUser: string;
  currentUserRole: UserRole;
}

type ReportTab = 'financial' | 'ledger';

/** Reports page shell: Financial Record stays the main/default tab. */
export const ReportsSection: React.FC<ReportsSectionProps> = ({
  sales,
  expenditures,
  products,
  stockMovements,
  ledgerBaseline,
  currentUser,
  currentUserRole,
}) => {
  const [tab, setTab] = React.useState<ReportTab>('financial');

  const tabButton = (id: ReportTab, label: string, Icon: typeof FileSpreadsheet) => (
    <button
      onClick={() => setTab(id)}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition border ${
        tab === id
          ? 'bg-cyan-600 text-white border-cyan-500 shadow-md shadow-cyan-900/30'
          : 'bg-[#0d1117] text-slate-400 border-[#30363d] hover:text-white hover:bg-[#21262d]'
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );

  return (
    <div>
      <div className="px-4 md:px-6 pt-4 flex flex-wrap items-center gap-2">
        {tabButton('financial', 'Financial Record', FileSpreadsheet)}
        {tabButton('ledger', 'Sales Journal', BookOpen)}
      </div>
      {tab === 'financial' ? (
        <FinancialReports
          sales={sales}
          expenditures={expenditures}
          products={products}
          currentUser={currentUser}
          currentUserRole={currentUserRole}
        />
      ) : (
        <LedgerReport
          sales={sales}
          expenditures={expenditures}
          products={products}
          stockMovements={stockMovements}
          baseline={ledgerBaseline}
          currentUser={currentUser}
          currentUserRole={currentUserRole}
        />
      )}
    </div>
  );
};
