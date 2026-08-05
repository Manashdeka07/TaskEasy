import React from 'react';
import { User, Category, SimpleTask, SimpleTaskActionLog, RecurringTask, Role } from '../types';

interface DashboardTabProps {
  currentUser: User;
  currentRole: Role;
  users: User[];
  simpleTasks: SimpleTask[];
  simpleLogs: SimpleTaskActionLog[];
  recurringTasks: RecurringTask[];
  categories: Category[];
  customers: any[];
  onQuickAction: (actionKey: 'user' | 'task' | 'customer' | 'category' | 'recurring') => void;
  triggerToast?: (msg: string) => void;
  onNavigateToTasks?: (filters: { category?: string; status?: string; assignee?: string }) => void;
  activeRecurringTask?: boolean;
}

export default function DashboardTab({
  currentUser,
  currentRole,
  users,
  simpleTasks,
  simpleLogs,
  recurringTasks,
  categories,
  customers,
  onQuickAction,
  triggerToast,
  onNavigateToTasks,
  activeRecurringTask,
}: DashboardTabProps) {
  const todayStr = '2026-05-22';

  // Compute Task Metrics
  const isCompleted = (status?: string) => {
    const s = (status || '').trim().toLowerCase();
    return s === 'completed' || s === 'done' || s.includes('completed') || s.includes('closed');
  };

  const totalTasks = simpleTasks.length;
  const pendingTasks = simpleTasks.filter(t => !isCompleted(t.status));
  const completedTasks = simpleTasks.filter(t => isCompleted(t.status));
  const overdueTasks = pendingTasks.filter(t => t.dueDate && t.dueDate < todayStr);

  // Detailed Employee Pending Tasks Breakdown (Assignee) (Employee, Total, Not yet started, In Progress)
  const pendingTasksTableData = React.useMemo(() => {
    const map: Record<string, { total: number; notStarted: number; inProgress: number }> = {};

    users.forEach(u => {
      map[u.name] = { total: 0, notStarted: 0, inProgress: 0 };
    });

    pendingTasks.forEach(t => {
      const st = (t.status || '').trim().toLowerCase();
      const isInProgress = st.includes('progress') || st === 'working' || st === 'ongoing';

      const people = new Set<string>();
      if (t.assignees && Array.isArray(t.assignees)) {
        t.assignees.forEach(a => {
          if (a && a.trim()) people.add(a.trim());
        });
      }
      if (people.size === 0) {
        people.add('Unassigned');
      }

      people.forEach(empName => {
        if (!map[empName]) {
          map[empName] = { total: 0, notStarted: 0, inProgress: 0 };
        }
        map[empName].total += 1;
        if (isInProgress) {
          map[empName].inProgress += 1;
        } else {
          map[empName].notStarted += 1;
        }
      });
    });

    return Object.entries(map)
      .map(([empName, stats]) => ({
        employee: empName,
        ...stats,
      }))
      .filter(row => row.total > 0)
      .sort((a, b) => b.total - a.total || a.employee.localeCompare(b.employee));
  }, [users, pendingTasks]);

  // Detailed Employee Pending Tasks Breakdown (Owner)
  const pendingTasksOwnerTableData = React.useMemo(() => {
    const map: Record<string, { total: number; notStarted: number; inProgress: number }> = {};

    users.forEach(u => {
      map[u.name] = { total: 0, notStarted: 0, inProgress: 0 };
    });

    pendingTasks.forEach(t => {
      const st = (t.status || '').trim().toLowerCase();
      const isInProgress = st.includes('progress') || st === 'working' || st === 'ongoing';

      const ownerName = (t.owner || '').trim() || 'Unassigned';

      if (!map[ownerName]) {
        map[ownerName] = { total: 0, notStarted: 0, inProgress: 0 };
      }
      map[ownerName].total += 1;
      if (isInProgress) {
        map[ownerName].inProgress += 1;
      } else {
        map[ownerName].notStarted += 1;
      }
    });

    return Object.entries(map)
      .map(([empName, stats]) => ({
        employee: empName,
        ...stats,
      }))
      .filter(row => row.total > 0)
      .sort((a, b) => b.total - a.total || a.employee.localeCompare(b.employee));
  }, [users, pendingTasks]);

  return (
    <div className="space-y-6 pb-12 animate-fade-in" id="dashboard-module">
      
      {/* Quick Action Buttons */}
      <div className="bg-sky-50/60 p-4 sm:p-5 rounded-2xl border border-sky-100 shadow-3xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => onQuickAction('task')}
            className="flex items-center justify-center py-3 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer text-xs sm:text-sm text-center"
          >
            <span>Add Task</span>
          </button>

          {activeRecurringTask !== false && (
            <button
              type="button"
              onClick={() => onQuickAction('recurring')}
              className="flex items-center justify-center py-3 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer text-xs sm:text-sm text-center"
            >
              <span>Add Recurring Task</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onQuickAction('user')}
            className="flex items-center justify-center py-3 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer text-xs sm:text-sm text-center"
          >
            <span>Add User</span>
          </button>

          <button
            type="button"
            onClick={() => onQuickAction('category')}
            className="flex items-center justify-center py-3 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer text-xs sm:text-sm text-center"
          >
            <span>Add Department</span>
          </button>

          <button
            type="button"
            onClick={() => onQuickAction('customer')}
            className="flex items-center justify-center py-3 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer text-xs sm:text-sm text-center"
          >
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="bg-sky-50/50 border border-sky-100 rounded-2xl p-5 shadow-3xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* TOTAL TASKS */}
          <div onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'All' })} className="bg-blue-50/70 p-4 rounded-xl border border-blue-200/80 shadow-2xs flex items-center justify-between cursor-pointer hover:border-blue-400 hover:shadow-md transition-all active:scale-95">
            <div className="text-[10px] font-black text-blue-900 uppercase tracking-wider">TOTAL TASKS</div>
            <div className="text-2xl font-black text-blue-950">{totalTasks}</div>
          </div>

          {/* PENDING */}
          <div onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'Pending' })} className="bg-amber-50/70 p-4 rounded-xl border border-amber-200/80 shadow-2xs flex items-center justify-between cursor-pointer hover:border-amber-400 hover:shadow-md transition-all active:scale-95">
            <div className="text-[10px] font-black text-amber-900 uppercase tracking-wider">PENDING</div>
            <div className="text-2xl font-black text-amber-950">{pendingTasks.length}</div>
          </div>

          {/* OVERDUE */}
          <div onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'Overdue' })} className="bg-rose-50/70 p-4 rounded-xl border border-rose-200/80 shadow-2xs flex items-center justify-between cursor-pointer hover:border-rose-400 hover:shadow-md transition-all active:scale-95">
            <div className="text-[10px] font-black text-rose-900 uppercase tracking-wider">OVERDUE</div>
            <div className="text-2xl font-black text-rose-950">{overdueTasks.length}</div>
          </div>

          {/* COMPLETED */}
          <div onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'Completed' })} className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200/80 shadow-2xs flex items-center justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all active:scale-95">
            <div className="text-[10px] font-black text-emerald-900 uppercase tracking-wider">COMPLETED</div>
            <div className="text-2xl font-black text-emerald-950">{completedTasks.length}</div>
          </div>

          {/* TOTAL USERS */}
          <div className="bg-purple-50/70 p-4 rounded-xl border border-purple-200/80 shadow-2xs flex items-center justify-between">
            <div className="text-[10px] font-black text-purple-900 uppercase tracking-wider">TOTAL USERS</div>
            <div className="text-2xl font-black text-purple-950">{users.length}</div>
          </div>
        </div>
      </div>

      {/* Pending Tasks (Assignee) Table */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-3xs space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Pending Tasks (Assignee)</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 text-slate-700 font-bold uppercase text-[11px] border-b border-slate-200">
                <th className="py-3 px-4 w-1/2 min-w-[220px]">Employee</th>
                <th className="py-3 px-4 text-center w-1/6">Total</th>
                <th className="py-3 px-4 text-center w-1/6">Not yet started</th>
                <th className="py-3 px-4 text-center w-1/6">In Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
              {pendingTasksTableData.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    No employees with pending assigned tasks found.
                  </td>
                </tr>
              ) : (
                pendingTasksTableData.map((row) => (
                  <tr 
                    key={row.employee} 
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ assignee: row.employee, status: 'Pending' })}
                      className="py-3 px-4 font-bold text-slate-800 cursor-pointer hover:underline"
                    >
                      {row.employee}
                    </td>
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ assignee: row.employee, status: 'Pending' })}
                      className="py-3 px-4 text-center cursor-pointer group"
                    >
                      <span className="inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-50 text-amber-900 border border-amber-200/80 group-hover:bg-amber-100 transition-colors">
                        {row.total}
                      </span>
                    </td>
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ assignee: row.employee, status: 'Not Yet Started' })}
                      className="py-3 px-4 text-center cursor-pointer group"
                    >
                      <span className={`inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 rounded-full text-xs font-extrabold transition-colors ${row.notStarted > 0 ? 'bg-slate-100 text-slate-700 border border-slate-200 group-hover:bg-slate-200' : 'text-slate-400'}`}>
                        {row.notStarted}
                      </span>
                    </td>
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ assignee: row.employee, status: 'In Progress' })}
                      className="py-3 px-4 text-center cursor-pointer group"
                    >
                      <span className={`inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 rounded-full text-xs font-extrabold transition-colors ${row.inProgress > 0 ? 'bg-blue-50 text-blue-700 border border-blue-200 group-hover:bg-blue-100' : 'text-slate-400'}`}>
                        {row.inProgress}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Tasks (Owner) Table */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-3xs space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Pending Tasks (Owner)</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 text-slate-700 font-bold uppercase text-[11px] border-b border-slate-200">
                <th className="py-3 px-4 w-1/2 min-w-[220px]">Employee (Owner)</th>
                <th className="py-3 px-4 text-center w-1/6">Total</th>
                <th className="py-3 px-4 text-center w-1/6">Not yet started</th>
                <th className="py-3 px-4 text-center w-1/6">In Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
              {pendingTasksOwnerTableData.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    No owners with pending tasks found.
                  </td>
                </tr>
              ) : (
                pendingTasksOwnerTableData.map((row) => (
                  <tr 
                    key={row.employee} 
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'Pending' })}
                      className="py-3 px-4 font-bold text-slate-800 cursor-pointer hover:underline"
                    >
                      {row.employee}
                    </td>
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'Pending' })}
                      className="py-3 px-4 text-center cursor-pointer group"
                    >
                      <span className="inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-50 text-amber-900 border border-amber-200/80 group-hover:bg-amber-100 transition-colors">
                        {row.total}
                      </span>
                    </td>
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'Not Yet Started' })}
                      className="py-3 px-4 text-center cursor-pointer group"
                    >
                      <span className={`inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 rounded-full text-xs font-extrabold transition-colors ${row.notStarted > 0 ? 'bg-slate-100 text-slate-700 border border-slate-200 group-hover:bg-slate-200' : 'text-slate-400'}`}>
                        {row.notStarted}
                      </span>
                    </td>
                    <td 
                      onClick={() => onNavigateToTasks && onNavigateToTasks({ status: 'In Progress' })}
                      className="py-3 px-4 text-center cursor-pointer group"
                    >
                      <span className={`inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 rounded-full text-xs font-extrabold transition-colors ${row.inProgress > 0 ? 'bg-blue-50 text-blue-700 border border-blue-200 group-hover:bg-blue-100' : 'text-slate-400'}`}>
                        {row.inProgress}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}



