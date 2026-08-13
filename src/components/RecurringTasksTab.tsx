import React, { useState } from 'react';
import SearchableSelect from './SearchableSelect';
import { RecurringTask, RecurringTaskActionLog, User, Category, Role, SimpleTask } from '../types';
import { formatDate, calculateNextActionDate } from '../utils';
import { exportToCSV, exportToPDF } from '../exportUtils';
import { 
  Search, 
  Plus, 
  Calendar, 
  Clock, 
  AlertCircle, 
  UserCheck, 
  CheckCircle2, 
  SlidersHorizontal, 
  ChevronRight,
  ChevronDown,
  User as UserIcon,
  Tag,
  Briefcase,
  Layers,
  X,
  Pencil,
  Trash2,
  Play,
  Pause,
  RefreshCw,
  History,
  CheckSquare,
  Square,
  LayoutGrid,
  List,
  Filter,
  ArrowUpDown,
  FileDown,
  FileText,
  Image as ImageIcon,
  Database
} from 'lucide-react';

interface RecurringTasksTabProps {
  key?: string;
  currentRole: Role;
  currentUser: User;
  recurringTasks: RecurringTask[];
  recurringLogs: RecurringTaskActionLog[];
  categories: Category[];
  users: User[];
  onAddRecurringTask: (t: RecurringTask) => void;
  onEditRecurringTask: (t: RecurringTask) => void;
  onDeleteRecurringTask: (id: string) => void;
  onToggleRecurringTaskStatus: (id: string) => void;
  onTriggerTaskManually: (id: string) => void;
  activeView?: 'fixed-days' | 'weekly' | 'monthly' | 'yearly' | 'recurring-update-log' | 'recurring-master' | 'pending-recurring';
  triggerToast?: (msg: string) => void;
  simpleTasks?: SimpleTask[];
  onUpdateSimpleTasks?: (updated: SimpleTask[]) => void;
  autoOpenModalKey?: string | null;
  onResetAutoOpenModalKey?: () => void;
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function RecurringTasksTab({
  currentRole,
  currentUser,
  recurringTasks,
  recurringLogs,
  categories,
  users,
  onAddRecurringTask,
  onEditRecurringTask,
  onDeleteRecurringTask,
  onToggleRecurringTaskStatus,
  onTriggerTaskManually,
  activeView = 'recurring-master',
  triggerToast,
  simpleTasks = [],
  onUpdateSimpleTasks,
  autoOpenModalKey,
  onResetAutoOpenModalKey,
}: RecurringTasksTabProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const isAdmin = currentRole === 'Admin' || currentUser?.role === 'Admin';

  React.useEffect(() => {
    if (autoOpenModalKey === 'recurring') {
      setShowCreateModal(true);
      if (onResetAutoOpenModalKey) onResetAutoOpenModalKey();
    }
  }, [autoOpenModalKey, onResetAutoOpenModalKey]);
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

  // Interactive sorting configurations
  const [taskSort, setTaskSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'desc' });

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<RecurringTask | null>(null);
  const [deletingTaskInfo, setDeletingTaskInfo] = useState<{ id?: string; title: string; isPendingInstance?: boolean; simpleTaskId?: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];

  // Form states
  const [newTitle, setNewTitle] = useState('');
  const [newFirm, setNewFirm] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newAssignees, setNewAssignees] = useState<string[]>([]);
  const [newRemarks, setNewRemarks] = useState('');
  const [newPriority, setNewPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [newRecurrenceType, setNewRecurrenceType] = useState<'Fixed Days' | 'Fixed Interval' | 'Weekly' | 'Monthly' | 'Yearly'>('Weekly');
  const [newFixedDays, setNewFixedDays] = useState<string[]>([]);
  const [newWeeklyDay, setNewWeeklyDay] = useState('Monday');
  const [newMonthlyDay, setNewMonthlyDay] = useState(1);
  const [newYearlyMonthDay, setNewYearlyMonthDay] = useState('01-01');
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newFrequencyDays, setNewFrequencyDays] = useState<number | ''>(15);
  const [newOwner, setNewOwner] = useState(currentUser.name || '');

  // Edit form states
  const [editTitle, setEditTitle] = useState('');
  const [editFirm, setEditFirm] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAssignees, setEditAssignees] = useState<string[]>([]);
  const [editRemarks, setEditRemarks] = useState('');
  const [editPriority, setEditPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [editRecurrenceType, setEditRecurrenceType] = useState<'Fixed Days' | 'Fixed Interval' | 'Weekly' | 'Monthly' | 'Yearly'>('Weekly');
  const [editFixedDays, setEditFixedDays] = useState<string[]>([]);
  const [editWeeklyDay, setEditWeeklyDay] = useState('Monday');
  const [editMonthlyDay, setEditMonthlyDay] = useState(1);
  const [editYearlyMonthDay, setEditYearlyMonthDay] = useState('01-01');
  const [editStartDate, setEditStartDate] = useState('');
  const [editFrequencyDays, setEditFrequencyDays] = useState<number | ''>(15);
  const [editOwner, setEditOwner] = useState('');
  
  const [createAssigneeDropdownOpen, setCreateAssigneeDropdownOpen] = useState(false);
  const [editAssigneeDropdownOpen, setEditAssigneeDropdownOpen] = useState(false);

  // Update Spawned Tasks modal states
  const [showUpdateTasksModal, setShowUpdateTasksModal] = useState(false);
  const [updatingRecurringTask, setUpdatingRecurringTask] = useState<RecurringTask | null>(null);
  const [updateFieldsSelection, setUpdateFieldsSelection] = useState({
    title: true,
    category: true,
    assignees: true,
    priority: true,
    remarks: true,
  });
  const [selectedSpawnedTaskIds, setSelectedSpawnedTaskIds] = useState<string[]>([]);
  const [customUpdateRemarks, setCustomUpdateRemarks] = useState('Synchronized with recurring task template.');

  const openUpdateTasksModal = (task: RecurringTask) => {
    setUpdatingRecurringTask(task);
    
    // Find matching tasks by recurringTaskId, template title, or pattern
    const matches = (simpleTasks || []).filter(st => 
      st.recurringTaskId === task.id || 
      st.title === task.title || 
      st.title === `[RECURRING] ${task.title}` ||
      st.title.includes(task.title)
    );
    
    // Select active (uncompleted) matches by default
    const defaultSelected = matches
      .filter(st => st.status !== 'Completed' && st.status !== 'Verified' && st.status !== 'Done')
      .map(st => st.id);
      
    setSelectedSpawnedTaskIds(defaultSelected);
    setCustomUpdateRemarks(`Synchronized with recurring template changes for "${task.title}".`);
    setShowUpdateTasksModal(true);
  };

  const handlePerformSync = () => {
    if (!updatingRecurringTask || !onUpdateSimpleTasks || !simpleTasks) return;
    
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    
    const updatedSimpleTasks = simpleTasks.map(st => {
      if (selectedSpawnedTaskIds.includes(st.id)) {
        const updatedFields: Partial<SimpleTask> = {};
        
        if (updateFieldsSelection.title) {
          if (st.title.startsWith('[RECURRING]')) {
            updatedFields.title = `[RECURRING] ${updatingRecurringTask.title}`;
          } else {
            updatedFields.title = updatingRecurringTask.title;
          }
        }
        if (updateFieldsSelection.category) {
          updatedFields.category = updatingRecurringTask.category;
        }
        if (updateFieldsSelection.assignees) {
          updatedFields.assignees = updatingRecurringTask.assignees;
        }
        if (updateFieldsSelection.priority) {
          updatedFields.priority = updatingRecurringTask.priority;
        }
        if (updateFieldsSelection.remarks) {
          updatedFields.remarks = updatingRecurringTask.remarks;
        }
        
        updatedFields.lastUpdateDate = timestamp;
        updatedFields.lastUpdateRemarks = customUpdateRemarks || 'Synchronized with recurring template changes.';
        updatedFields.recurringTaskId = updatingRecurringTask.id;
        
        return {
          ...st,
          ...updatedFields,
        };
      }
      return st;
    });
    
    onUpdateSimpleTasks(updatedSimpleTasks);
    setShowUpdateTasksModal(false);
    if (triggerToast) {
      triggerToast(`Successfully synchronized ${selectedSpawnedTaskIds.length} spawned task instances!`);
    }
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Sync edit form with task
  const openEditModal = (task: RecurringTask) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditFirm(task.firm || '');
    setEditCategory(task.category);
    setEditAssignees(task.assignees);
    setEditRemarks(task.remarks);
    setEditPriority(task.priority);
    setEditRecurrenceType(task.recurrenceType);
    setEditFixedDays(task.fixedDays || []);
    setEditWeeklyDay(task.weeklyDay || 'Monday');
    setEditMonthlyDay(task.monthlyDay || 1);
    setEditYearlyMonthDay(task.yearlyMonthDay || '01-01');
    setEditStartDate(task.startDate || new Date().toISOString().split('T')[0]);
    setEditFrequencyDays(task.frequencyDays || 15);
    setEditOwner(task.owner || currentUser.name || '');
    setModalError(null);
    setShowEditModal(true);
  };

  const handleCreateTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return setModalError('Title is required');
    if (!newCategory) return setModalError('Category is required');
    if (!newOwner) return setModalError('Owner is required');
    if (newAssignees.length === 0) return setModalError('At least one assignee is required');
    if (newStartDate && newStartDate < todayStr) return setModalError(`Start Date must be greater than or equal to today (${formatDate(todayStr)})`);

    const newTask: RecurringTask = {
      id: 'RT-' + Date.now(),
      title: newTitle.trim(),
      firm: newFirm.trim() || undefined,
      owner: newOwner,
      category: newCategory,
      assignees: newAssignees,
      remarks: newRemarks.trim(),
      priority: newPriority,
      status: 'Active',
      recurrenceType: newRecurrenceType,
      fixedDays: newRecurrenceType === 'Fixed Days' ? newFixedDays : undefined,
      weeklyDay: newRecurrenceType === 'Weekly' ? newWeeklyDay : undefined,
      monthlyDay: newRecurrenceType === 'Monthly' ? Number(newMonthlyDay) : undefined,
      yearlyMonthDay: newRecurrenceType === 'Yearly' ? newYearlyMonthDay : undefined,
      startDate: newStartDate,
      frequencyDays: newRecurrenceType === 'Fixed Interval' ? Number(newFrequencyDays || 15) : undefined,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    onAddRecurringTask(newTask);
    setShowCreateModal(false);
    triggerToast?.(`Recurring task "${newTask.title}" added successfully!`);
    resetForm();
  };

  const handleEditTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    if (!editTitle.trim()) return setModalError('Title is required');
    if (!editCategory) return setModalError('Category is required');
    if (!editOwner) return setModalError('Owner is required');
    if (editAssignees.length === 0) return setModalError('At least one assignee is required');

    const updatedTask: RecurringTask = {
      ...editingTask,
      title: editTitle.trim(),
      firm: editFirm.trim() || undefined,
      owner: editOwner,
      category: editCategory,
      assignees: editAssignees,
      remarks: editRemarks.trim(),
      priority: editPriority,
      recurrenceType: editRecurrenceType,
      fixedDays: editRecurrenceType === 'Fixed Days' ? editFixedDays : undefined,
      weeklyDay: editRecurrenceType === 'Weekly' ? editWeeklyDay : undefined,
      monthlyDay: editRecurrenceType === 'Monthly' ? Number(editMonthlyDay) : undefined,
      yearlyMonthDay: editRecurrenceType === 'Yearly' ? editYearlyMonthDay : undefined,
      startDate: editStartDate,
      frequencyDays: editRecurrenceType === 'Fixed Interval' ? Number(editFrequencyDays || 15) : undefined,
    };

    onEditRecurringTask(updatedTask);
    setShowEditModal(false);
    triggerToast?.(`Recurring task "${updatedTask.title}" updated successfully!`);
  };

  const resetForm = () => {
    setNewTitle('');
    setNewFirm('');
    setNewCategory('');
    setNewAssignees([]);
    setNewRemarks('');
    setNewPriority('Medium');
    setNewRecurrenceType('Weekly');
    setNewFixedDays([]);
    setNewWeeklyDay('Monday');
    setNewMonthlyDay(1);
    setNewYearlyMonthDay('01-01');
    setNewStartDate(new Date().toISOString().split('T')[0]);
    setNewFrequencyDays(15);
    setNewOwner(currentUser.name || '');
    setModalError(null);
  };

  const toggleDaySelection = (day: string, isEdit = false) => {
    if (isEdit) {
      if (editFixedDays.includes(day)) {
        setEditFixedDays(editFixedDays.filter(d => d !== day));
      } else {
        setEditFixedDays([...editFixedDays, day]);
      }
    } else {
      if (newFixedDays.includes(day)) {
        setNewFixedDays(newFixedDays.filter(d => d !== day));
      } else {
        setNewFixedDays([...newFixedDays, day]);
      }
    }
  };

  // Dynamically load Customer Names from Master Tab customer records
  const customerOptions = React.useMemo(() => {
    try {
      const saved = localStorage.getItem('tms_customers_list_v3') || localStorage.getItem('tms_clients_list_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((c: any) => c.status === 'Active' || !c.status).map((c: any) => c.name);
        }
      }
    } catch (e) {
      // ignore
    }
    return [
      'Hindustan Global Services Limited',
      'Capgemini Capital Partners LLC'
    ];
  }, []);

  // Filtering
  const getFilteredTasks = () => {
    let list = [...recurringTasks];

    // Filter by type depending on activeView
    if (activeView === 'fixed-days') {
      list = list.filter(t => t.recurrenceType === 'Fixed Days');
    } else if (activeView === 'weekly') {
      list = list.filter(t => t.recurrenceType === 'Weekly');
    } else if (activeView === 'monthly') {
      list = list.filter(t => t.recurrenceType === 'Monthly');
    } else if (activeView === 'yearly') {
      list = list.filter(t => t.recurrenceType === 'Yearly');
    }

    // Filters from top controls
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      list = list.filter(t => 
        t.title.toLowerCase().includes(search) ||
        t.owner.toLowerCase().includes(search) ||
        t.remarks.toLowerCase().includes(search) ||
        (t.firm && t.firm.toLowerCase().includes(search))
      );
    }

    if (filterCategory !== 'All') {
      list = list.filter(t => t.category === filterCategory);
    }

    if (filterPriority !== 'All') {
      list = list.filter(t => t.priority === filterPriority);
    }

    if (filterStatus !== 'All') {
      list = list.filter(t => t.status === filterStatus);
    }

    return list;
  };

  const getFilteredLogs = () => {
    let list = [...recurringLogs];
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      list = list.filter(l => 
        l.recurringTaskTitle.toLowerCase().includes(search) ||
        l.remarks.toLowerCase().includes(search)
      );
    }
    return list.sort((a, b) => b.triggerDate.localeCompare(a.triggerDate));
  };

  const getPendingRecurringItems = () => {
    const items: Array<{
      id: string;
      recurringTaskId: string;
      title: string;
      priority: 'Low' | 'Medium' | 'High';
      category: string;
      owner: string;
      assignees: string[];
      remarks: string;
      nextActionDate: string;
      status: string;
      isSimpleTaskInstance: boolean;
      simpleTaskRef?: SimpleTask;
      recurringTaskRef?: RecurringTask;
    }> = [];

    const registeredRecurringIds = new Set<string>();

    // 1. Simple tasks generated from recurring templates that are not completed
    simpleTasks.forEach(st => {
      if (st.recurringTaskId && st.status !== 'Completed') {
        registeredRecurringIds.add(st.recurringTaskId);
        const parentTask = recurringTasks.find(rt => rt.id === st.recurringTaskId);
        items.push({
          id: st.id,
          recurringTaskId: st.recurringTaskId,
          title: st.title.replace(/^\[RECURRING\]\s*/, ''),
          priority: st.priority,
          category: st.category || parentTask?.category || 'General',
          owner: st.owner || parentTask?.owner || 'System',
          assignees: st.assignees || parentTask?.assignees || [],
          remarks: st.remarks || parentTask?.remarks || '',
          nextActionDate: st.dueDate || (parentTask ? calculateNextActionDate(parentTask) : st.date),
          status: st.status,
          isSimpleTaskInstance: true,
          simpleTaskRef: st,
          recurringTaskRef: parentTask,
        });
      }
    });

    // 2. Active recurring task templates whose status is 'Active' and not completed in simpleTasks
    recurringTasks.forEach(rt => {
      if (rt.status === 'Active' && !registeredRecurringIds.has(rt.id)) {
        items.push({
          id: rt.id,
          recurringTaskId: rt.id,
          title: rt.title,
          priority: rt.priority,
          category: rt.category,
          owner: rt.owner,
          assignees: rt.assignees,
          remarks: rt.remarks,
          nextActionDate: calculateNextActionDate(rt),
          status: 'Pending',
          isSimpleTaskInstance: false,
          recurringTaskRef: rt,
        });
      }
    });

    // Apply filter controls
    let filtered = items;
    if (searchTerm.trim()) {
      const s = searchTerm.toLowerCase();
      filtered = filtered.filter(i =>
        i.title.toLowerCase().includes(s) ||
        i.owner.toLowerCase().includes(s) ||
        i.remarks.toLowerCase().includes(s)
      );
    }

    if (filterCategory !== 'All') {
      filtered = filtered.filter(i => i.category === filterCategory);
    }

    if (filterPriority !== 'All') {
      filtered = filtered.filter(i => i.priority === filterPriority);
    }

    if (filterStatus !== 'All') {
      filtered = filtered.filter(i => i.status === filterStatus);
    }

    return filtered;
  };

  const filteredTasks = getFilteredTasks();
  const filteredLogs = getFilteredLogs();
  const pendingItems = getPendingRecurringItems();

  // Dynamic sorting for the standard Tasks List
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const factor = taskSort.dir === 'asc' ? 1 : -1;
    const valA = a[taskSort.key as keyof RecurringTask] || '';
    const valB = b[taskSort.key as keyof RecurringTask] || '';

    if (Array.isArray(valA) && Array.isArray(valB)) {
      return factor * valA.join(', ').localeCompare(valB.join(', '));
    }

    if (typeof valA === 'string' && typeof valB === 'string') {
      return factor * valA.localeCompare(valB);
    }
    return factor * (String(valA).localeCompare(String(valB)));
  });

  // Paginated collections
  const totalItemsCount = activeView === 'recurring-update-log'
    ? filteredLogs.length
    : activeView === 'pending-recurring'
    ? pendingItems.length
    : sortedTasks.length;

  const totalPages = Math.ceil(totalItemsCount / itemsPerPage) || 1;

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTasks = sortedTasks.slice(startIndex, startIndex + itemsPerPage);
  const paginatedPendingItems = pendingItems.slice(startIndex, startIndex + itemsPerPage);
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + itemsPerPage);

  const getPriorityBadgeClass = (priority: 'Low' | 'Medium' | 'High') => {
    switch (priority) {
      case 'High': return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Low': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const getRecurrenceLabel = (task: RecurringTask) => {
    switch (task.recurrenceType) {
      case 'Fixed Days':
        return `Days: ${task.fixedDays?.join(', ') || 'None'}`;
      case 'Weekly':
        return `Weekly on ${task.weeklyDay}`;
      case 'Monthly':
        return `Monthly on Day ${task.monthlyDay}`;
      case 'Yearly':
        return `Yearly on ${task.yearlyMonthDay}`;
    }
  };

  const handleExportCSV = () => {
    if (activeView === 'recurring-update-log') {
      if (filteredLogs.length === 0) {
        if (triggerToast) triggerToast('No logs available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Trigger Date', 'Recurring Task Title', 'Status', 'Remarks/Notes'];
      const rows = filteredLogs.map((log, i) => [
        i + 1,
        log.triggerDate || '',
        log.recurringTaskTitle || '',
        log.status || '',
        log.remarks || ''
      ]);
      exportToCSV(`Recurring_Task_Logs_${new Date().toISOString().split('T')[0]}`, headers, rows);
      if (triggerToast) triggerToast('Recurring task logs exported to CSV.');
    } else if (activeView === 'pending-recurring') {
      if (pendingItems.length === 0) {
        if (triggerToast) triggerToast('No pending items available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Task Name', 'Category', 'Priority', 'Owner', 'Assignees', 'Next Action Date', 'Status', 'Remarks'];
      const rows = pendingItems.map((item, i) => [
        i + 1,
        item.title || '',
        item.category || '',
        item.priority || '',
        item.owner || '',
        item.assignees ? item.assignees.join('; ') : '',
        item.nextActionDate || '',
        item.status || '',
        item.remarks || ''
      ]);
      exportToCSV(`Pending_Recurring_Tasks_${new Date().toISOString().split('T')[0]}`, headers, rows);
      if (triggerToast) triggerToast('Pending recurring tasks exported to CSV.');
    } else {
      if (sortedTasks.length === 0) {
        if (triggerToast) triggerToast('No recurring tasks available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Task Name', 'Category', 'Priority', 'Owner', 'Assignees', 'Recurrence Schedule', 'Start Date', 'Next Action Date', 'Remarks'];
      const rows = sortedTasks.map((task, i) => [
        i + 1,
        task.title || '',
        task.category || '',
        task.priority || '',
        task.owner || '',
        task.assignees ? task.assignees.join('; ') : '',
        getRecurrenceLabel(task) || '',
        task.startDate || '',
        calculateNextActionDate(task) || '',
        task.remarks || ''
      ]);
      exportToCSV(`Recurring_Tasks_${activeView}_${new Date().toISOString().split('T')[0]}`, headers, rows);
      if (triggerToast) triggerToast('Recurring tasks schedule exported to CSV.');
    }
  };

  const handleExportPDF = () => {
    if (activeView === 'recurring-update-log') {
      if (filteredLogs.length === 0) {
        if (triggerToast) triggerToast('No logs available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Trigger Date', 'Recurring Task Title', 'Status', 'Remarks/Notes'];
      const rows = filteredLogs.map((log, i) => [
        i + 1,
        log.triggerDate || '',
        log.recurringTaskTitle || '',
        log.status || '',
        log.remarks || ''
      ]);
      exportToPDF('Recurring Tasks Action Logs Report', headers, rows, `Recurring_Task_Logs_${new Date().toISOString().split('T')[0]}`);
      if (triggerToast) triggerToast('Recurring task logs exported to PDF.');
    } else if (activeView === 'pending-recurring') {
      if (pendingItems.length === 0) {
        if (triggerToast) triggerToast('No pending items available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Task Name', 'Category', 'Priority', 'Owner', 'Assignees', 'Next Action Date', 'Status', 'Remarks'];
      const rows = pendingItems.map((item, i) => [
        i + 1,
        item.title || '',
        item.category || '',
        item.priority || '',
        item.owner || '',
        item.assignees ? item.assignees.join('; ') : '',
        item.nextActionDate || '',
        item.status || '',
        item.remarks || ''
      ]);
      exportToPDF('Pending Active Recurring Tasks Report', headers, rows, `Pending_Recurring_Tasks_${new Date().toISOString().split('T')[0]}`);
      if (triggerToast) triggerToast('Pending recurring tasks exported to PDF.');
    } else {
      if (sortedTasks.length === 0) {
        if (triggerToast) triggerToast('No recurring tasks available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Task Name', 'Category', 'Priority', 'Owner', 'Assignees', 'Recurrence Schedule', 'Start Date', 'Next Action Date', 'Remarks'];
      const rows = sortedTasks.map((task, i) => [
        i + 1,
        task.title || '',
        task.category || '',
        task.priority || '',
        task.owner || '',
        task.assignees ? task.assignees.join('; ') : '',
        getRecurrenceLabel(task) || '',
        task.startDate || '',
        calculateNextActionDate(task) || '',
        task.remarks || ''
      ]);
      exportToPDF(`Recurring Tasks Schedule Report (${activeView})`, headers, rows, `Recurring_Tasks_${activeView}_${new Date().toISOString().split('T')[0]}`);
      if (triggerToast) triggerToast('Recurring tasks schedule exported to PDF.');
    }
  };

  return (
    <div className="space-y-6 pb-20" id="recurring-tasks-container">
      {/* Unified compact toolbar and search controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm" id="recurring-controls-bar">
        <div className="relative flex-1">
          <input
            id="recurring-task-search-input"
            type="text"
            placeholder=""
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full px-3.5 py-2 text-xs border border-slate-305 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-850"
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="recurring-export-csv-btn"
            onClick={handleExportCSV}
            title="Download CSV"
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
          >
            <FileDown className="h-4 w-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            id="recurring-export-pdf-btn"
            onClick={handleExportPDF}
            title="Download PDF"
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
          >
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">PDF</span>
          </button>
          {activeView !== 'recurring-update-log' && (
            <button
              id="toggle-recurring-filters-btn"
              onClick={() => setShowFilters(!showFilters)}
              title="Toggle Filters"
              className={`flex items-center justify-center p-2.5 rounded-lg transition-all shadow-xs cursor-pointer border select-none h-9 w-9 ${
                showFilters 
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent' 
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              <Filter className="h-4 w-4" />
            </button>
          )}

          {activeView !== 'recurring-update-log' && (
            <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden h-9 bg-slate-50 p-0.5 shadow-3xs">
              <button
                type="button"
                id="recurring-view-mode-card-btn"
                onClick={() => setViewMode('card')}
                className={`flex items-center justify-center w-8 rounded-md transition-all cursor-pointer select-none h-full ${
                  viewMode === 'card'
                    ? 'bg-indigo-600 text-white shadow-3xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
                title="Grouped Cards View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                id="recurring-view-mode-table-btn"
                onClick={() => setViewMode('table')}
                className={`flex items-center justify-center w-8 rounded-md transition-all cursor-pointer select-none h-full ${
                  viewMode === 'table'
                    ? 'bg-indigo-600 text-white shadow-3xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
                title="Table List View"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          )}


        </div>
      </div>

      {/* Advanced Filter panel matching Simple Tasks style */}
      {showFilters && activeView !== 'recurring-update-log' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-100 p-4 rounded-xl border border-slate-200 text-xs text-slate-700 animate-fadeIn" id="expanded-filters">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">category</label>
            <select
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
              className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold"
            >
              <option value="All">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Priority</label>
            <select
              value={filterPriority}
              onChange={(e) => { setFilterPriority(e.target.value); setCurrentPage(1); }}
              className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
              className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
            </select>
          </div>
        </div>
      )}

      {/* MAIN RENDER ENGINE */}
      {activeView === 'recurring-update-log' ? (
        /* ACTION LOG VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="logs-container">
          {paginatedLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <History className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-sm font-semibold text-slate-600">No action logs found</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">There are no matching background action logs recorded in the system.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-wider border-b border-slate-100">
                    <th className="py-4 px-6">Action Log ID</th>
                    <th className="py-4 px-6">Recurring Task Title</th>
                    <th className="py-4 px-6">Action Timestamp</th>
                    <th className="py-4 px-6">Status Code</th>
                    <th className="py-4 px-6">Remarks / Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                  {paginatedLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60 transition-all">
                      <td className="py-4 px-6 font-mono font-semibold text-slate-500 text-[11px]">{log.id}</td>
                      <td className="py-4 px-6 font-bold text-slate-800">{log.recurringTaskTitle}</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                          <Calendar className="h-3.5 w-3.5" />
                          {log.triggerDate}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-cyan-50 text-cyan-700 border border-cyan-200">
                          {log.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-500 font-medium italic">{log.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeView === 'pending-recurring' ? (
        /* PENDING RECURRING TASKS VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="pending-recurring-container">
          {paginatedPendingItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 bg-white rounded-2xl text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-400 mb-4 animate-bounce" />
              <p className="text-sm font-bold text-slate-700">No pending recurring tasks</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                All recurring tasks in Recurring Master are up to date!
              </p>
            </div>
          ) : viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="table-auto min-w-[1100px] w-full border-collapse border border-slate-200 text-xs text-left">
                <thead className="bg-[#1e293b] text-slate-100 font-extrabold text-[10px] uppercase tracking-wider select-none">
                  <tr>
                    <th className="border border-slate-700 px-4 py-3 text-center w-16">Sl. No.</th>
                    <th className="border border-slate-700 px-4 py-3 w-80">Recurring Task</th>
                    <th className="border border-slate-700 px-4 py-3 w-24">Priority</th>
                    <th className="border border-slate-700 px-4 py-3 w-32">Category</th>
                    <th className="border border-slate-700 px-4 py-3 w-36">Next Action Date</th>
                    <th className="border border-slate-700 px-4 py-3 w-36 text-center">Status</th>
                    <th className="border border-slate-700 px-4 py-3 w-48">Assignees</th>
                    <th className="border border-slate-700 px-4 py-3 text-right w-40">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-600 bg-white font-medium">
                  {paginatedPendingItems.map((item, index) => {
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors font-semibold text-[11px]">
                        <td className="border border-slate-200 px-4 py-3.5 text-center text-slate-900 font-bold bg-slate-50/45">
                          {startIndex + index + 1}
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5 whitespace-normal break-words">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-slate-900 text-xs">
                              {item.title}
                            </span>
                            <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-amber-200">
                              Recurring
                            </span>
                          </div>
                          {item.remarks && (
                            <p className="text-[10px] text-slate-400 font-normal mt-0.5 whitespace-pre-wrap break-words">{item.remarks}</p>
                          )}
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${getPriorityBadgeClass(item.priority)}`}>
                            {item.priority}
                          </span>
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5">
                          <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-indigo-755 text-[10px] font-bold">
                            {item.category}
                          </span>
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-xs">
                            <Calendar className="h-3 w-3 text-amber-600" />
                            <span>{formatDate(item.nextActionDate)}</span>
                          </span>
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5 text-center">
                          <select
                            value={item.status}
                            onChange={(e) => {
                              const newStatus = e.target.value;
                              if (item.isSimpleTaskInstance && item.simpleTaskRef && onUpdateSimpleTasks) {
                                const updated = simpleTasks.map(st => st.id === item.id ? { ...st, status: newStatus as any } : st);
                                onUpdateSimpleTasks(updated);
                                if (triggerToast) triggerToast(`Task updated to ${newStatus}`);
                              } else if (item.recurringTaskRef) {
                                onTriggerTaskManually(item.recurringTaskRef.id);
                                if (triggerToast) triggerToast(`Task updated to ${newStatus}!`);
                              }
                            }}
                            className="text-[11px] font-extrabold px-2 py-1 rounded border border-slate-300 bg-white shadow-3xs cursor-pointer focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="Not Yet Started">Not Yet Started</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Pending">Pending</option>
                            <option value="Completed">Mark Completed</option>
                          </select>
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {item.assignees.map((email, idx) => (
                              <span key={idx} className="bg-slate-100 border border-slate-250 text-slate-755 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                {email}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="border border-slate-200 px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1.5">
                            {item.recurringTaskRef && (
                              <button
                                type="button"
                                onClick={() => openEditModal(item.recurringTaskRef!)}
                                className="p-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-md transition-all shadow-3xs cursor-pointer"
                                title="Edit Recurring Task Schedule"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (item.recurringTaskRef) {
                                  setDeletingTaskInfo({ id: item.recurringTaskRef.id, title: item.title });
                                } else if (item.isSimpleTaskInstance) {
                                  setDeletingTaskInfo({ title: item.title, isPendingInstance: true, simpleTaskId: item.id });
                                }
                              }}
                              className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md transition-all shadow-3xs cursor-pointer"
                              title="Delete Task"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* CARD VIEW FOR PENDING RECURRING TASKS */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
              {paginatedPendingItems.map((item) => (
                <div key={item.id} className="bg-white rounded-2xl border border-amber-200/80 shadow-sm p-5 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start">
                      <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase border ${getPriorityBadgeClass(item.priority)}`}>
                        {item.priority}
                      </span>
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-200">
                        Pending Recurring
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 mt-2">{item.title}</h3>
                    {item.remarks && <p className="text-xs text-slate-500 italic mt-1">{item.remarks}</p>}
                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs flex justify-between items-center text-slate-600 font-semibold">
                      <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-extrabold">
                        <Calendar className="h-3.5 w-3.5 text-amber-600" />
                        {formatDate(item.nextActionDate)}
                      </span>
                      <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-bold">{item.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <select
                      value={item.status}
                      onChange={(e) => {
                        const newStatus = e.target.value;
                        if (item.isSimpleTaskInstance && item.simpleTaskRef && onUpdateSimpleTasks) {
                          const updated = simpleTasks.map(st => st.id === item.id ? { ...st, status: newStatus as any } : st);
                          onUpdateSimpleTasks(updated);
                          if (triggerToast) triggerToast(`Task updated to ${newStatus}`);
                        } else if (item.recurringTaskRef) {
                          onTriggerTaskManually(item.recurringTaskRef.id);
                          if (triggerToast) triggerToast(`Task updated to ${newStatus}!`);
                        }
                      }}
                      className="text-xs font-bold px-2 py-1 rounded border border-slate-300 bg-white"
                    >
                      <option value="Not Yet Started">Not Yet Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Pending">Pending</option>
                      <option value="Completed">Mark Completed</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      {item.recurringTaskRef && (
                        <button
                          type="button"
                          onClick={() => openEditModal(item.recurringTaskRef!)}
                          className="p-1.5 bg-amber-500 text-white rounded-md hover:bg-amber-600 cursor-pointer"
                          title="Edit Recurring Task"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (item.recurringTaskRef) {
                            setDeletingTaskInfo({ id: item.recurringTaskRef.id, title: item.title });
                          } else if (item.isSimpleTaskInstance) {
                            setDeletingTaskInfo({ title: item.title, isPendingInstance: true, simpleTaskId: item.id });
                          }
                        }}
                        className="p-1.5 bg-rose-600 text-white rounded-md hover:bg-rose-700 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* TASK CARDS / TABLE WORKSPACE */
        <div>
          {paginatedTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 bg-white rounded-2xl border border-dashed border-slate-200 shadow-sm text-center">
              <AlertCircle className="h-12 w-12 text-indigo-300 mb-4 animate-bounce" />
              <p className="text-sm font-bold text-slate-700">No recurring tasks found</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                {searchTerm || filterCategory !== 'All' || filterPriority !== 'All' || filterStatus !== 'All'
                  ? 'Try relaxing your active filter criteria to find more matching schedules.'
                  : 'Get started by creating your very first recurring compliance task.'}
              </p>
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-auto min-w-[1200px] w-full border-collapse border border-slate-200 text-xs text-left">
                  <thead className="bg-[#1e293b] text-slate-100 font-extrabold text-[10px] uppercase tracking-wider select-none">
                    <tr>
                      <th className="border border-slate-700 px-4 py-3 text-center uppercase whitespace-normal break-words w-16 font-extrabold select-none">
                        Sl. No.
                      </th>
                      <th 
                        onClick={() => setTaskSort({ key: 'title', dir: taskSort.key === 'title' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                        className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words bg-[#1e293b] text-slate-100 w-72"
                      >
                        <div className="flex items-center space-x-1 justify-between">
                          <span>Recurring Task</span>
                          <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                        </div>
                      </th>
                      <th 
                        onClick={() => setTaskSort({ key: 'firm', dir: taskSort.key === 'firm' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                        className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words bg-[#1e293b] text-slate-100 w-48"
                      >
                        <div className="flex items-center space-x-1 justify-between">
                          <span>Customer</span>
                          <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                        </div>
                      </th>
                      <th className="border border-slate-700 px-4 py-3 font-black uppercase whitespace-normal break-words font-mono bg-[#1e293b] text-slate-100 w-64">Notes</th>
                      <th 
                        onClick={() => setTaskSort({ key: 'category', dir: taskSort.key === 'category' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                        className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-nowrap w-32"
                      >
                        <div className="flex items-center space-x-1 justify-between">
                          <span>Category</span>
                          <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                        </div>
                      </th>
                      <th 
                        onClick={() => setTaskSort({ key: 'recurrenceType', dir: taskSort.key === 'recurrenceType' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                        className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-nowrap w-48"
                      >
                        <div className="flex items-center space-x-1 justify-between">
                          <span>Recurrence Period</span>
                          <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                        </div>
                      </th>
                      <th className="border border-slate-700 px-4 py-3 font-extrabold uppercase whitespace-nowrap bg-[#1e293b] text-slate-100 w-36">
                        <span>Next Action Date</span>
                      </th>
                      <th className="border border-slate-700 px-4 py-3 font-black uppercase whitespace-normal break-words w-48">Assignee</th>
                      <th className="border border-slate-700 px-4 py-3 text-right uppercase whitespace-normal break-words w-48">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-900 bg-white font-semibold">
                    {paginatedTasks.map((task, index) => {
                      return (
                        <tr 
                          key={task.id} 
                          className={`transition-colors font-semibold text-[11px] ${
                            task.priority === 'High' 
                              ? 'bg-[#E63946]/5 hover:bg-[#E63946]/10' 
                              : task.priority === 'Medium' 
                              ? 'bg-[#F4A261]/5 hover:bg-[#F4A261]/10' 
                              : 'bg-[#2A9D8F]/5 hover:bg-[#2A9D8F]/10'
                          }`}
                        >
                          {/* Sl. No. column */}
                          <td className="border border-slate-200 px-4 py-3 text-center text-slate-950 font-extrabold bg-slate-50/45 w-16">
                            {(currentPage - 1) * itemsPerPage + index + 1}
                          </td>

                          {/* Recurring Task Title column */}
                          <td className="border border-slate-200 px-4 py-3 whitespace-normal break-words bg-blue-50/20">
                            <span className="font-extrabold text-blue-950 text-xs leading-snug">
                              {task.title}
                            </span>
                          </td>

                          {/* Customer Column */}
                          <td className="border border-slate-200 px-4 py-3 whitespace-normal break-words bg-amber-50/20">
                            <span className="font-extrabold text-amber-950 text-xs leading-snug">
                              {task.firm || <span className="text-slate-900 italic font-semibold">N/A</span>}
                            </span>
                          </td>

                          {/* Notes/Remarks Column */}
                          <td className="border border-slate-200 px-4 py-3 text-slate-900 font-semibold whitespace-normal break-words min-w-[200px]">
                            <div className="leading-relaxed whitespace-pre-wrap break-words text-slate-900" title={task.remarks}>{task.remarks || <span className="text-slate-900 italic font-semibold">No details</span>}</div>
                          </td>

                          {/* Category column */}
                          <td className="border border-slate-200 px-4 py-3 text-slate-950 font-extrabold whitespace-nowrap">
                            {task.category}
                          </td>

                          {/* Schedule / Recurrence Column */}
                          <td className="border border-slate-200 px-4 py-3 text-slate-950 font-extrabold text-xs">
                            <span className="inline-flex items-center space-x-1 text-amber-950 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
                              <Clock className="h-3 w-3 shrink-0 text-amber-600" />
                              <span>{getRecurrenceLabel(task)}</span>
                            </span>
                          </td>

                          {/* Next Action Date column */}
                          <td className="border border-slate-200 px-4 py-3 whitespace-nowrap text-xs">
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-slate-950 font-extrabold">
                              <Calendar className="h-3 w-3 text-indigo-700 shrink-0" />
                              <span className="text-slate-950 font-extrabold">{formatDate(calculateNextActionDate(task))}</span>
                            </span>
                          </td>

                          {/* Assignee Column */}
                          <td className="border border-slate-200 px-4 py-3 text-slate-950 font-extrabold whitespace-normal break-words">
                            {task.assignees && task.assignees.length > 0 ? (
                              task.assignees.map(email => {
                                const userObj = users.find(u => u.email === email || u.name === email);
                                return userObj ? userObj.name : email;
                              }).join(', ')
                            ) : '-'}
                          </td>

                          {/* Actions Column */}
                          <td className="border border-slate-200 px-4 py-3 text-right whitespace-nowrap animate-fadeIn">
                            <div className="flex items-center justify-end space-x-1.5">
                              {/* Edit Schedule Button */}
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-3xs"
                                title="Edit Schedule Details"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              {/* Delete Schedule Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setDeletingTaskInfo({ id: task.id, title: task.title });
                                }}
                                className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-3xs"
                                title="Delete Schedule"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="recurring-cards-grid">
              {paginatedTasks.map((task) => (
                <div 
                  key={task.id} 
                  className={`bg-white rounded-xl border transition-all duration-300 overflow-hidden shadow-xs hover:shadow-sm flex flex-col justify-between ${
                    task.status === 'Paused' ? 'border-slate-300 bg-slate-50/70' : 'border-amber-200 hover:border-amber-400'
                  }`}
                >
                  {/* Card Header area - Compact, no ID badge, no Priority badge */}
                  <div className="p-3.5 space-y-2.5">
                    <div>
                      <h3 className="text-sm font-black text-slate-950 leading-snug line-clamp-2">{task.title}</h3>
                    </div>

                    {/* Customer Field */}
                    <div className="text-xs text-amber-950 bg-amber-50/90 p-2 rounded-lg border border-amber-200/90 font-bold flex items-center gap-2">
                      <Briefcase className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                      <span className="text-slate-900 font-extrabold">Customer:</span>
                      <span className="font-extrabold text-amber-950 truncate">{task.firm || 'N/A'}</span>
                    </div>

                    {/* Notes Field */}
                    <div className="text-xs text-slate-900 bg-slate-50 p-2 rounded-lg border border-slate-200 font-medium">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-900 mb-0.5">Notes</div>
                      <p className="italic whitespace-pre-wrap break-words text-slate-900 font-semibold">
                        "{task.remarks || 'No detailed instructions written.'}"
                      </p>
                    </div>

                    {/* Metadata details */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-[11px] text-slate-900 font-extrabold">
                      <div className="flex items-center space-x-1.5">
                        <Tag className="h-3.5 w-3.5 text-slate-700 shrink-0" />
                        <span className="text-slate-900 font-extrabold">Category:</span>
                        <span className="truncate text-slate-950 font-black">{task.category}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <UserIcon className="h-3.5 w-3.5 text-slate-700 shrink-0" />
                        <span className="text-slate-900 font-extrabold">Owner:</span>
                        <span className="truncate text-slate-950 font-bold">{task.owner}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 col-span-2">
                        <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span className="text-slate-900 font-extrabold">Recurrence Period:</span>
                        <span className="font-extrabold text-amber-950 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-[10px]">
                          {getRecurrenceLabel(task)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1.5 col-span-2">
                        <Calendar className="h-3.5 w-3.5 text-indigo-700 shrink-0" />
                        <span className="text-slate-900 font-extrabold">Next Action Date:</span>
                        <span className="font-extrabold text-slate-950 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded text-xs">
                          {formatDate(calculateNextActionDate(task))}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card footer control deck */}
                  <div className="bg-slate-50 px-3.5 py-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
                    {/* Assignee visual list */}
                    <div className="flex items-center space-x-1.5 overflow-hidden text-[11px]">
                      <UserIcon className="h-3.5 w-3.5 text-slate-700 shrink-0" />
                      <span className="text-slate-900 font-extrabold shrink-0">Assignee:</span>
                      <div className="flex flex-wrap gap-1 items-center">
                        {task.assignees && task.assignees.length > 0 ? (
                          task.assignees.map((email) => {
                            const userObj = users.find(u => u.email === email || u.name === email);
                            const name = userObj ? userObj.name : email;
                            return (
                              <span 
                                key={email} 
                                title={email}
                                className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-950 text-[10px] font-extrabold shrink-0"
                              >
                                {name}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-slate-900 italic font-semibold">None</span>
                        )}
                      </div>
                    </div>

                    {/* Quick interactive Actions */}
                    <div className="flex items-center space-x-1.5 shrink-0">
                      {/* Edit Schedule Button */}
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        title="Edit Schedule"
                        className="p-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer shadow-3xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete Schedule Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setDeletingTaskInfo({ id: task.id, title: task.title });
                        }}
                        title="Delete Schedule"
                        className="p-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white transition-all cursor-pointer shadow-3xs"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pagination control footer */}
      <div className="flex justify-center items-center px-4 py-3 bg-white rounded-xl border border-slate-200 shadow-xs text-xs" id="pagination-panel">
        <div className="flex items-center space-x-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            className="px-2.5 py-1.5 border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-l-md disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-3xs cursor-pointer"
          >
            Previous
          </button>
          
          {getPageNumbers().map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`ellipsis-${idx}`} className="px-2 py-1 text-xs text-slate-400 select-none">
                  ...
                </span>
              );
            }
            const active = p === currentPage;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setCurrentPage(p as number)}
                className={`px-3 py-1.5 border text-xs font-extrabold transition-all cursor-pointer shadow-3xs ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white z-10'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {p}
              </button>
            );
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            className="px-2.5 py-1.5 border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-r-md disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-3xs cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>

      {/* CREATE RECURRING TASK MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in" id="create-modal-backdrop">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up" id="create-modal-content">
            {/* Modal Header */}
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold text-slate-900">Add Recurring Task</h3>
              <button 
                type="button"
                onClick={() => { setShowCreateModal(false); setCreateAssigneeDropdownOpen(false); }} 
                className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateTaskSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {modalError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-rose-700 text-xs font-semibold animate-pulse">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    <span>{modalError}</span>
                  </div>
                )}

                {/* Customer Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer Name</label>
                  <SearchableSelect
                    options={customerOptions}
                    value={newFirm}
                    onChange={val => setNewFirm(val)}
                    placeholder="Select Customer..."
                  />
                </div>

                {/* Task Title */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task<span className="text-red-500 ml-0.5">*</span></label>
                  <input
                    type="text"
                    placeholder=""
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <textarea
                    placeholder=""
                    value={newRemarks}
                    onChange={(e) => setNewRemarks(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 h-16 resize-none"
                  />
                </div>

                {/* Owner, Department, Assignee */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner Name<span className="text-red-500 ml-0.5">*</span></label>
                    <select
                      value={newOwner}
                      required
                      onChange={(e) => setNewOwner(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800"
                    >
                      <option value="">-- Select Owner --</option>
                      {users.map(u => (
                        <option key={u.id} value={u.name}>{u.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Department<span className="text-red-500 ml-0.5">*</span></label>
                    <select
                      value={newCategory}
                      required
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800"
                    >
                      <option value="">-- Select Department --</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Assignee<span className="text-red-500 ml-0.5">*</span></label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setCreateAssigneeDropdownOpen(!createAssigneeDropdownOpen)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800 flex justify-between items-center"
                      >
                        <span className="truncate">
                          {newAssignees.length === 0 
                            ? '-- Select Assignee --' 
                            : newAssignees.map(email => users.find(u => u.email === email)?.name || email).join(', ')
                          }
                        </span>
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      </button>
                      {createAssigneeDropdownOpen && (
                        <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-50 p-2 space-y-1">
                          {users.map(u => {
                            const isChecked = newAssignees.includes(u.email);
                            return (
                              <label key={u.id} className="flex items-center space-x-2 px-2.5 py-1.5 hover:bg-slate-50 rounded-lg cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    if (isChecked) {
                                      setNewAssignees(newAssignees.filter(email => email !== u.email));
                                    } else {
                                      setNewAssignees([...newAssignees, u.email]);
                                    }
                                  }}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer shrink-0"
                                />
                                <span className="font-semibold text-slate-800 text-xs truncate">{u.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Period */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Recurrence Period<span className="text-red-500 ml-0.5">*</span></label>
                  <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
                    {[
                      { value: 'Fixed Interval', label: 'Fixed Days' },
                      { value: 'Weekly', label: 'Weekly' },
                      { value: 'Monthly', label: 'Monthly' },
                      { value: 'Yearly', label: 'Yearly' }
                    ].map(item => {
                      const isSelected = newRecurrenceType === item.value || (item.value === 'Fixed Interval' && newRecurrenceType === 'Fixed Days');
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => {
                            setNewRecurrenceType(item.value as any);
                          }}
                          className={`py-1.5 px-1 text-[11px] font-extrabold rounded-lg text-center transition-all cursor-pointer uppercase ${
                            isSelected 
                              ? 'bg-indigo-600 text-white shadow-xs' 
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Rule Details + Start Date */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(newRecurrenceType === 'Fixed Interval' || newRecurrenceType === 'Fixed Days') && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Frequency (Days)<span className="text-red-500 ml-0.5">*</span></label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 15"
                        required
                        value={newFrequencyDays}
                        onChange={(e) => setNewFrequencyDays(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  )}

                  {newRecurrenceType === 'Weekly' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Day of Week<span className="text-red-500 ml-0.5">*</span></label>
                      <select
                        value={newWeeklyDay}
                        onChange={(e) => setNewWeeklyDay(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      >
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                        <option value="Sunday">Sunday</option>
                      </select>
                    </div>
                  )}

                  {newRecurrenceType === 'Monthly' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Day of Month (1-31)<span className="text-red-500 ml-0.5">*</span></label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        placeholder="e.g. 5"
                        required
                        value={newMonthlyDay}
                        onChange={(e) => setNewMonthlyDay(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  )}

                  {newRecurrenceType === 'Yearly' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Month<span className="text-red-500 ml-0.5">*</span></label>
                        <select
                          value={newYearlyMonthDay.split('-')[0]}
                          onChange={(e) => {
                            const currentDay = newYearlyMonthDay.split('-')[1] || '01';
                            setNewYearlyMonthDay(`${e.target.value}-${currentDay}`);
                          }}
                          className="w-full px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                        >
                          <option value="01">January</option>
                          <option value="02">February</option>
                          <option value="03">March</option>
                          <option value="04">April</option>
                          <option value="05">May</option>
                          <option value="06">June</option>
                          <option value="07">July</option>
                          <option value="08">August</option>
                          <option value="09">September</option>
                          <option value="10">October</option>
                          <option value="11">November</option>
                          <option value="12">December</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Day (1-31)<span className="text-red-500 ml-0.5">*</span></label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          placeholder="1"
                          required
                          value={Number(newYearlyMonthDay.split('-')[1] || 1)}
                          onChange={(e) => {
                            const currentMonth = newYearlyMonthDay.split('-')[0] || '01';
                            const dayStr = String(e.target.value).padStart(2, '0');
                            setNewYearlyMonthDay(`${currentMonth}-${dayStr}`);
                          }}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start Date<span className="text-red-500 ml-0.5">*</span></label>
                    <div className="relative">
                      <input
                        type="date"
                        required
                        min={todayStr}
                        value={newStartDate}
                        onChange={(e) => setNewStartDate(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* Priority Level */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority Level</label>
                  <div className="flex h-[38px] space-x-1" id="priority-button-group">
                    {(['Low', 'Medium', 'High'] as const).map(p => {
                      const isActive = newPriority === p;
                      let activeStyle = '';
                      if (p === 'Low') {
                        activeStyle = isActive 
                          ? 'bg-[#2A9D8F] text-white border-[#2A9D8F] font-extrabold shadow-3xs' 
                          : 'bg-white text-[#2A9D8F] border-slate-200 hover:bg-[#2A9D8F]/5';
                      } else if (p === 'Medium') {
                        activeStyle = isActive 
                          ? 'bg-[#F4A261] text-white border-[#F4A261] font-extrabold shadow-3xs' 
                          : 'bg-white text-[#b25b18] border-slate-200 hover:bg-[#F4A261]/5';
                      } else {
                        activeStyle = isActive 
                          ? 'bg-[#E63946] text-white border-[#E63946] font-extrabold shadow-3xs' 
                          : 'bg-white text-[#E63946] border-slate-200 hover:bg-[#E63946]/5';
                      }
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setNewPriority(p)}
                          className={`flex-1 py-1 px-1.5 text-center text-[10.5px] uppercase tracking-wide border rounded-lg transition-all cursor-pointer ${activeStyle}`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex justify-end space-x-2 text-xs shrink-0 font-bold">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setCreateAssigneeDropdownOpen(false); }}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg min-h-[38px] cursor-pointer font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 min-h-[38px] cursor-pointer"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT RECURRING TASK MODAL */}
      {showEditModal && editingTask && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in" id="edit-modal-backdrop">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up" id="edit-modal-content">
            {/* Modal Header */}
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold text-slate-900">Edit Recurring Task</h3>
              <button 
                type="button"
                onClick={() => { setShowEditModal(false); setEditAssigneeDropdownOpen(false); }} 
                className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleEditTaskSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {modalError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-rose-700 text-xs font-semibold animate-pulse">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    <span>{modalError}</span>
                  </div>
                )}

                {/* Customer Name */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer Name</label>
                  <SearchableSelect
                    options={customerOptions}
                    value={editFirm}
                    onChange={val => setEditFirm(val)}
                    placeholder="Select Customer..."
                  />
                </div>

                {/* Task Title */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task<span className="text-red-500 ml-0.5">*</span></label>
                  <input
                    type="text"
                    placeholder=""
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <textarea
                    placeholder=""
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 h-16 resize-none"
                  />
                </div>

                {/* Owner, Department, Assignee */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner Name<span className="text-red-500 ml-0.5">*</span></label>
                    <select
                      value={editOwner}
                      required
                      onChange={(e) => setEditOwner(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800"
                    >
                      <option value="">-- Select Owner --</option>
                      {users.map(u => (
                        <option key={u.id} value={u.name}>{u.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Department<span className="text-red-500 ml-0.5">*</span></label>
                    <select
                      value={editCategory}
                      required
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800"
                    >
                      <option value="">-- Select Department --</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Assignee<span className="text-red-500 ml-0.5">*</span></label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setEditAssigneeDropdownOpen(!editAssigneeDropdownOpen)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800 flex justify-between items-center"
                      >
                        <span className="truncate">
                          {editAssignees.length === 0 
                            ? '-- Select Assignee --' 
                            : editAssignees.map(email => users.find(u => u.email === email)?.name || email).join(', ')
                          }
                        </span>
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      </button>
                      {editAssigneeDropdownOpen && (
                        <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-50 p-2 space-y-1">
                          {users.map(u => {
                            const isChecked = editAssignees.includes(u.email);
                            return (
                              <label key={u.id} className="flex items-center space-x-2 px-2.5 py-1.5 hover:bg-slate-50 rounded-lg cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    if (isChecked) {
                                      setEditAssignees(editAssignees.filter(email => email !== u.email));
                                    } else {
                                      setEditAssignees([...editAssignees, u.email]);
                                    }
                                  }}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer shrink-0"
                                />
                                <span className="font-semibold text-slate-800 text-xs truncate">{u.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Period */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Recurrence Period<span className="text-red-500 ml-0.5">*</span></label>
                  <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
                    {[
                      { value: 'Fixed Interval', label: 'Fixed Days' },
                      { value: 'Weekly', label: 'Weekly' },
                      { value: 'Monthly', label: 'Monthly' },
                      { value: 'Yearly', label: 'Yearly' }
                    ].map(item => {
                      const isSelected = editRecurrenceType === item.value || (item.value === 'Fixed Interval' && editRecurrenceType === 'Fixed Days');
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => {
                            setEditRecurrenceType(item.value as any);
                          }}
                          className={`py-1.5 px-1 text-[11px] font-extrabold rounded-lg text-center transition-all cursor-pointer uppercase ${
                            isSelected 
                              ? 'bg-indigo-600 text-white shadow-xs' 
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Rule Details + Start Date */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(editRecurrenceType === 'Fixed Interval' || editRecurrenceType === 'Fixed Days') && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Frequency (Days)<span className="text-red-500 ml-0.5">*</span></label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 15"
                        required
                        value={editFrequencyDays}
                        onChange={(e) => setEditFrequencyDays(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  )}

                  {editRecurrenceType === 'Weekly' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Day of Week<span className="text-red-500 ml-0.5">*</span></label>
                      <select
                        value={editWeeklyDay}
                        onChange={(e) => setEditWeeklyDay(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      >
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                        <option value="Sunday">Sunday</option>
                      </select>
                    </div>
                  )}

                  {editRecurrenceType === 'Monthly' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Day of Month (1-31)<span className="text-red-500 ml-0.5">*</span></label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        placeholder="e.g. 5"
                        required
                        value={editMonthlyDay}
                        onChange={(e) => setEditMonthlyDay(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  )}

                  {editRecurrenceType === 'Yearly' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Month<span className="text-red-500 ml-0.5">*</span></label>
                        <select
                          value={editYearlyMonthDay.split('-')[0]}
                          onChange={(e) => {
                            const currentDay = editYearlyMonthDay.split('-')[1] || '01';
                            setEditYearlyMonthDay(`${e.target.value}-${currentDay}`);
                          }}
                          className="w-full px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                        >
                          <option value="01">January</option>
                          <option value="02">February</option>
                          <option value="03">March</option>
                          <option value="04">April</option>
                          <option value="05">May</option>
                          <option value="06">June</option>
                          <option value="07">July</option>
                          <option value="08">August</option>
                          <option value="09">September</option>
                          <option value="10">October</option>
                          <option value="11">November</option>
                          <option value="12">December</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Day (1-31)<span className="text-red-500 ml-0.5">*</span></label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          placeholder="1"
                          required
                          value={Number(editYearlyMonthDay.split('-')[1] || 1)}
                          onChange={(e) => {
                            const currentMonth = editYearlyMonthDay.split('-')[0] || '01';
                            const dayStr = String(e.target.value).padStart(2, '0');
                            setEditYearlyMonthDay(`${currentMonth}-${dayStr}`);
                          }}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start Date<span className="text-red-500 ml-0.5">*</span></label>
                    <div className="relative">
                      <input
                        type="date"
                        required
                        value={editStartDate}
                        onChange={(e) => setEditStartDate(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* Priority Level */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority Level</label>
                  <div className="flex h-[38px] space-x-1" id="edit-priority-button-group">
                    {(['Low', 'Medium', 'High'] as const).map(p => {
                      const isActive = editPriority === p;
                      let activeStyle = '';
                      if (p === 'Low') {
                        activeStyle = isActive 
                          ? 'bg-[#2A9D8F] text-white border-[#2A9D8F] font-extrabold shadow-3xs' 
                          : 'bg-white text-[#2A9D8F] border-slate-200 hover:bg-[#2A9D8F]/5';
                      } else if (p === 'Medium') {
                        activeStyle = isActive 
                          ? 'bg-[#F4A261] text-white border-[#F4A261] font-extrabold shadow-3xs' 
                          : 'bg-white text-[#b25b18] border-slate-200 hover:bg-[#F4A261]/5';
                      } else {
                        activeStyle = isActive 
                          ? 'bg-[#E63946] text-white border-[#E63946] font-extrabold shadow-3xs' 
                          : 'bg-white text-[#E63946] border-slate-200 hover:bg-[#E63946]/5';
                      }
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setEditPriority(p)}
                          className={`flex-1 py-1 px-1.5 text-center text-[10.5px] uppercase tracking-wide border rounded-lg transition-all cursor-pointer ${activeStyle}`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex justify-end space-x-2 text-xs shrink-0 font-bold">
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setEditAssigneeDropdownOpen(false); }}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg min-h-[38px] cursor-pointer font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 min-h-[38px] cursor-pointer"
                >
                  Update Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPDATE SPAWNED TASKS MODAL */}
      {showUpdateTasksModal && updatingRecurringTask && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-100 animate-fadeIn" id="update-tasks-modal-backdrop">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scaleIn" id="update-tasks-modal-content">
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4.5 border-b border-slate-150 bg-slate-50/80 shrink-0">
              <div className="flex items-center space-x-2">
                <Database className="h-5 w-5 text-indigo-600 animate-pulse" />
                <div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Update Associated Backlog Tasks</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">Propagate template changes to active spawned task instances</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowUpdateTasksModal(false)}
                className="p-1.5 hover:bg-rose-100/80 rounded-lg text-rose-700 hover:text-rose-900 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Info alert */}
              <div className="bg-indigo-50/75 border border-indigo-100 p-4 rounded-xl flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                <div className="text-xs text-indigo-950">
                  <p className="font-bold">Sync Template Values</p>
                  <p className="mt-1 text-indigo-800 leading-relaxed">
                    You have selected <span className="font-black">"{updatingRecurringTask.title}"</span>. Use this panel to copy current template settings (like assignees, remarks, priority, or categories) to already generated active task instances.
                  </p>
                </div>
              </div>

              {/* Step 1: Select fields to propagate */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                  <span className="bg-slate-200 text-slate-700 w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-bold">1</span>
                  <span>Select Template Fields to Sync</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {Object.entries({
                    title: 'Task Title',
                    category: 'Category',
                    assignees: 'Assignees',
                    priority: 'Priority',
                    remarks: 'Procedure SOP Remarks',
                  }).map(([key, label]) => {
                    const isChecked = updateFieldsSelection[key as keyof typeof updateFieldsSelection];
                    return (
                      <label
                        key={key}
                        className={`flex items-center space-x-2.5 p-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-indigo-50/50 border-indigo-200 text-indigo-950 shadow-3xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setUpdateFieldsSelection({
                              ...updateFieldsSelection,
                              [key]: !isChecked,
                            })
                          }
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Select spawned tasks to update */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                    <span className="bg-slate-200 text-slate-700 w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-bold">2</span>
                    <span>Select Spatially Linked Tasks</span>
                  </h4>
                  {/* Select/Deselect All buttons */}
                  <div className="flex space-x-2 text-[10px] font-bold uppercase text-indigo-600">
                    <button
                      type="button"
                      onClick={() => {
                        const matches = (simpleTasks || []).filter(st =>
                          st.recurringTaskId === updatingRecurringTask.id ||
                          st.title === updatingRecurringTask.title ||
                          st.title === `[RECURRING] ${updatingRecurringTask.title}` ||
                          st.title.includes(updatingRecurringTask.title)
                        ).map(st => st.id);
                        setSelectedSpawnedTaskIds(matches);
                      }}
                      className="hover:underline cursor-pointer"
                    >
                      All
                    </button>
                    <span>|</span>
                    <button
                      type="button"
                      onClick={() => {
                        const matches = (simpleTasks || []).filter(st =>
                          (st.recurringTaskId === updatingRecurringTask.id ||
                          st.title === updatingRecurringTask.title ||
                          st.title === `[RECURRING] ${updatingRecurringTask.title}` ||
                          st.title.includes(updatingRecurringTask.title)) &&
                          st.status !== 'Completed' && st.status !== 'Verified' && st.status !== 'Done'
                        ).map(st => st.id);
                        setSelectedSpawnedTaskIds(matches);
                      }}
                      className="hover:underline cursor-pointer"
                    >
                      Only Active
                    </button>
                    <span>|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedSpawnedTaskIds([])}
                      className="hover:underline cursor-pointer text-slate-500"
                    >
                      None
                    </button>
                  </div>
                </div>

                {/* Filter and display match lists */}
                {(() => {
                  const matches = (simpleTasks || []).filter(st =>
                    st.recurringTaskId === updatingRecurringTask.id ||
                    st.title === updatingRecurringTask.title ||
                    st.title === `[RECURRING] ${updatingRecurringTask.title}` ||
                    st.title.includes(updatingRecurringTask.title)
                  );

                  if (matches.length === 0) {
                    return (
                      <div className="text-center py-6 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-xs font-bold text-slate-400 uppercase">No Generated Tasks Found</p>
                        <p className="text-[10px] text-slate-400 mt-1">There are no active or completed simple tasks linked to this template.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="border border-slate-150 rounded-xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-slate-100 shadow-3xs">
                      {matches.map(st => {
                        const isChecked = selectedSpawnedTaskIds.includes(st.id);
                        const isCompleted = st.status === 'Completed' || st.status === 'Verified' || st.status === 'Done';
                        return (
                          <div
                            key={st.id}
                            className={`flex items-center justify-between p-3 transition-colors ${
                              isChecked ? 'bg-indigo-50/20' : 'bg-white hover:bg-slate-50'
                            }`}
                          >
                            <label className="flex items-center space-x-3 cursor-pointer flex-1 min-w-0 pr-4">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setSelectedSpawnedTaskIds(selectedSpawnedTaskIds.filter(id => id !== st.id));
                                  } else {
                                    setSelectedSpawnedTaskIds([...selectedSpawnedTaskIds, st.id]);
                                  }
                                }}
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center space-x-2">
                                  <span className="text-xs font-black text-slate-700 truncate">{st.title}</span>
                                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm ${
                                    isCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {st.status}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-2.5 text-[10px] font-bold text-slate-400 mt-0.5">
                                  <span>Firm: <span className="text-slate-500">{st.firm}</span></span>
                                  <span>•</span>
                                  <span>Due: <span className="text-slate-500">{st.dueDate}</span></span>
                                  <span>•</span>
                                  <span>Priority: <span className="text-slate-500">{st.priority}</span></span>
                                </div>
                              </div>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Update Log Message */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                  <span className="bg-slate-200 text-slate-700 w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-bold">3</span>
                  <span>Specify Sync Log Remarks</span>
                </h4>
                <input
                  type="text"
                  value={customUpdateRemarks}
                  onChange={(e) => setCustomUpdateRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800 bg-white shadow-3xs"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end space-x-2.5 px-6 py-4.5 border-t border-slate-150 bg-slate-50/80 shrink-0">
              <button
                type="button"
                onClick={() => setShowUpdateTasksModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedSpawnedTaskIds.length === 0}
                onClick={handlePerformSync}
                className={`px-5 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg flex items-center space-x-1.5 cursor-pointer ${
                  selectedSpawnedTaskIds.length === 0
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none hover:shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                <span>Synchronize {selectedSpawnedTaskIds.length} Tasks</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PERMANENT DELETE CONFIRMATION MODAL */}
      {deletingTaskInfo && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in" id="delete-modal-backdrop">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200 animate-scale-up space-y-4" id="delete-modal-content">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-2.5 bg-rose-100 rounded-full shrink-0">
                <Trash2 className="h-5 w-5 text-rose-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Permanently Delete Task</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-900 font-bold">"{deletingTaskInfo.title}"</strong> and all its recurrence rules? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingTaskInfo(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-lg hover:bg-slate-50 text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deletingTaskInfo.isPendingInstance && deletingTaskInfo.simpleTaskId && onUpdateSimpleTasks) {
                    const updated = simpleTasks.filter(st => st.id !== deletingTaskInfo.simpleTaskId);
                    onUpdateSimpleTasks(updated);
                  } else if (deletingTaskInfo.id) {
                    onDeleteRecurringTask(deletingTaskInfo.id);
                  }
                  if (triggerToast) triggerToast(`Recurring task "${deletingTaskInfo.title}" permanently deleted!`);
                  setDeletingTaskInfo(null);
                }}
                className="px-4 py-2 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 text-xs transition-colors shadow-sm cursor-pointer"
              >
                Yes, Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
