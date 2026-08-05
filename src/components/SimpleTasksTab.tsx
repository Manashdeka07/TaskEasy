import React, { useState } from 'react';
import SearchableSelect from './SearchableSelect';
import { SimpleTask, SimpleTaskActionLog, User, Category, StatusMaster, Role } from '../types';
import { formatDate } from '../utils';
import { exportToCSV, exportToPDF } from '../exportUtils';
import { 
  Search, 
  Plus, 
  Calendar, 
  Clock, 
  AlertCircle, 
  FileText, 
  UserCheck, 
  MessageSquare, 
  ClipboardList, 
  CheckCircle2, 
  SlidersHorizontal, 
  ChevronRight,
  Image as ImageIcon,
  FileDown,
  User as UserIcon,
  Users,
  Tag,
  Briefcase,
  Layers,
  CheckSquare,
  UploadCloud,
  Eye,
  Trash2,
  Lock,
  ArrowUpDown,
  X,
  Pencil,
  History,
  Filter,
  LayoutGrid,
  List,
  ChevronDown
} from 'lucide-react';

const formatTaskTitle = (title: string | undefined): string => {
  if (!title) return '';
  return title.replace(/^\[RECURRING\]\s*/i, '');
};

const getDisplayRemarks = (remarks: string | undefined): string => {
  if (!remarks) return '';
  const clean = remarks.trim();
  if (
    clean === 'Task created.' ||
    clean === 'Task created and assigned.' ||
    clean === 'Task initialized and assigned.' ||
    clean === 'Task assigned to employees.'
  ) {
    return '';
  }
  return remarks;
};

interface SimpleTasksTabProps {
  key?: string;
  currentRole: Role;
  currentUser: User;
  tasks: SimpleTask[];
  logs: SimpleTaskActionLog[];
  categories: Category[];
  statuses: StatusMaster[];
  users: User[];
  onAddTask: (t: SimpleTask) => void;
  onUpdateTask: (
    taskId: string,
    newStatus: string,
    remarks: string,
    updaterName: string,
    updatePhotoUrl?: string,
    minutes?: string,
    updateMultiplePhotos?: string[],
    nextActionDate?: string
  ) => void;
  onEditTask: (t: SimpleTask) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteLog?: (logId: string) => void;
  activeView?: 'All' | 'EmployeeWisePending' | 'CategoryWise' | 'Logs';
  triggerToast?: (msg: string) => void;
  autoOpenModalKey?: string | null;
  onResetAutoOpenModalKey?: () => void;
  dashboardFilters?: { category?: string; status?: string; assignee?: string; ts: number } | null;
}

export default function SimpleTasksTab({
  currentRole,
  currentUser,
  tasks,
  logs,
  categories,
  statuses,
  users,
  onAddTask,
  onUpdateTask,
  onEditTask,
  onDeleteTask,
  onDeleteLog,
  activeView = 'All',
  triggerToast,
  autoOpenModalKey,
  onResetAutoOpenModalKey,
  dashboardFilters,
}: SimpleTasksTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterAssignee, setFilterAssignee] = useState('All');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterUpdateStartDate, setFilterUpdateStartDate] = useState('');
  const [filterUpdateEndDate, setFilterUpdateEndDate] = useState('');
  React.useEffect(() => {
    if (dashboardFilters) {
      setFilterCategory(dashboardFilters.category || 'All');
      setFilterStatus(dashboardFilters.status || 'All');
      setFilterAssignee(dashboardFilters.assignee || 'All');
      setFilterPriority('All');
      setFilterStartDate('');
      setFilterEndDate('');
      setFilterUpdateStartDate('');
      setFilterUpdateEndDate('');
    }
  }, [dashboardFilters]);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Interactive sorting configurations
  const [taskSort, setTaskSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'desc' });
  const [logSort, setLogSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'updateDate', dir: 'desc' });

  // Pagination states for tasks and audit logs
  const [tasksCurrentPage, setTasksCurrentPage] = useState(1);
  const [logsCurrentPage, setLogsCurrentPage] = useState(1);
  const [tasksPageSize, setTasksPageSize] = useState(20);
  const [logsPageSize, setLogsPageSize] = useState(20);

  React.useEffect(() => {
    if (!dashboardFilters) {
      setFilterStatus('All');
    }
  }, [activeView]);

  // Auto-reset current pages to 1 on filter changes to prevent out of bounds
  React.useEffect(() => {
    setTasksCurrentPage(1);
  }, [searchTerm, filterCategory, filterPriority, filterStatus, filterAssignee, filterStartDate, filterEndDate, filterUpdateStartDate, filterUpdateEndDate]);

  React.useEffect(() => {
    setLogsCurrentPage(1);
  }, [searchTerm, filterCategory, filterPriority, filterStatus, filterAssignee, filterStartDate, filterEndDate, filterUpdateStartDate, filterUpdateEndDate]);

  // Modal control states
  const [showCreateModal, setShowCreateModal] = useState(false);

  React.useEffect(() => {
    if (autoOpenModalKey === 'task') {
      setShowCreateModal(true);
      if (onResetAutoOpenModalKey) onResetAutoOpenModalKey();
    }
  }, [autoOpenModalKey, onResetAutoOpenModalKey]);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<SimpleTask | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  
  // Interactive full-screen image viewer state
  const [viewingPhotoUrl, setViewingPhotoUrl] = useState<string | null>(null);
  const [viewingPhotoIndex, setViewingPhotoIndex] = useState<number>(0);

  // New task form fields
  const [newTitle, setNewTitle] = useState('');
  const [newFirm, setNewFirm] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newAssignees, setNewAssignees] = useState<string[]>([]);
  const [newRemarks, setNewRemarks] = useState('');
  const [newPriority, setNewPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [newOwner, setNewOwner] = useState(currentUser.name);
  
  // Task media upload storage (Base64 conversion)
  const [taskPhotos, setTaskPhotos] = useState<string[]>([]);

  // Update task form fields
  const [updateStatus, setUpdateStatus] = useState('');
  const [updateRemarks, setUpdateRemarks] = useState('');
  const [updateMinutes, setUpdateMinutes] = useState('');
  const [updatePhoto, setUpdatePhoto] = useState<string>('');
  const [updatePhotos, setUpdatePhotos] = useState<string[]>([]);
  const [updateNextActionDate, setUpdateNextActionDate] = useState('');

  // Edit task states
  const [showEditModal, setShowEditModal] = useState(false);
  const [createAssigneeDropdownOpen, setCreateAssigneeDropdownOpen] = useState(false);
  const [editAssigneeDropdownOpen, setEditAssigneeDropdownOpen] = useState(false);
  
  const createAssigneeDropdownRef = React.useRef<HTMLDivElement>(null);
  const editAssigneeDropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (createAssigneeDropdownRef.current && !createAssigneeDropdownRef.current.contains(event.target as Node)) {
        setCreateAssigneeDropdownOpen(false);
      }
      if (editAssigneeDropdownRef.current && !editAssigneeDropdownRef.current.contains(event.target as Node)) {
        setEditAssigneeDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const [editingTask, setEditingTask] = useState<SimpleTask | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editFirm, setEditFirm] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAssignees, setEditAssignees] = useState<string[]>([]);
  const [editRemarks, setEditRemarks] = useState('');
  const [editPriority, setEditPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [editOwner, setEditOwner] = useState('');
  const [editPhotos, setEditPhotos] = useState<string[]>([]);

  // History states
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyTaskId, setHistoryTaskId] = useState<string | null>(null);

  // Two column grid details modal
  const [showGridDetailsModal, setShowGridDetailsModal] = useState(false);
  const [gridDetailsTask, setGridDetailsTask] = useState<SimpleTask | null>(null);

  React.useEffect(() => {
    if (showCreateModal || showUpdateModal || showEditModal) {
      setModalError(null);
    }
  }, [showCreateModal, showUpdateModal, showEditModal]);

  const todayStr = '2026-05-22';
  const tomorrowObj = new Date('2026-05-22T00:00:00');
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const tomorrowStr = tomorrowObj.toISOString().split('T')[0];
  const getDueDateBadge = (dueDate: string | undefined, status: string | undefined) => {
    const isCompleted = status === 'Completed';
    if (!dueDate) {
      return (
        <span className="text-[9px] font-bold px-1.5 py-0.5 border border-slate-200/80 bg-slate-100/80 text-slate-500 rounded-md flex items-center gap-1 uppercase font-mono tracking-wide">
          <Calendar className="h-2.5 w-2.5 shrink-0 text-slate-400" />
          No Due Date
        </span>
      );
    }
    
    if (isCompleted) {
      return (
        <span className="text-[9px] font-bold px-1.5 py-0.5 border border-emerald-200 bg-emerald-50/80 text-emerald-750 rounded-md flex items-center gap-1 uppercase font-mono tracking-wide">
          <Calendar className="h-2.5 w-2.5 shrink-0 text-emerald-500" />
          Due: {formatDate(dueDate)} (Done)
        </span>
      );
    }

    if (dueDate < todayStr) {
      return (
        <span className="text-[9px] font-black px-1.5 py-0.5 border border-rose-300 bg-rose-50/95 text-rose-700 rounded-md flex items-center gap-1 uppercase font-mono tracking-wide animate-pulse">
          <Calendar className="h-2.5 w-2.5 shrink-0 text-rose-500" />
          Overdue: {formatDate(dueDate)}
        </span>
      );
    }

    if (dueDate === todayStr) {
      return (
        <span className="text-[9px] font-black px-1.5 py-0.5 border border-amber-300 bg-amber-50/95 text-amber-700 rounded-md flex items-center gap-1 uppercase font-mono tracking-wide">
          <Calendar className="h-2.5 w-2.5 shrink-0 text-amber-500" />
          Due Today: {formatDate(dueDate)}
        </span>
      );
    }

    return (
      <span className="text-[9px] font-bold px-1.5 py-0.5 border border-indigo-200 bg-indigo-50/80 text-indigo-700 rounded-md flex items-center gap-1 uppercase font-mono tracking-wide">
        <Calendar className="h-2.5 w-2.5 shrink-0 text-indigo-400" />
        Due: {formatDate(dueDate)}
      </span>
    );
  };
  const isAdmin = currentRole === 'Admin';
  const activeEmployees = users.filter(u => u.role === 'Employee' && u.isActive);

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
    // Fallback options if no customer data is present in LocalStorage yet
    return [
      'Hindustan Global Services Limited',
      'Capgemini Capital Partners LLC'
    ];
  }, []);

  // Media helper for base64 encoding files
  const handleMediaUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'photo' | 'pdf',
    setBase64: (val: string) => void,
    setFilename?: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (setFilename) setFilename(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenEdit = (task: SimpleTask) => {
    setEditingTask(task);
    setEditTitle(formatTaskTitle(task.title));
    setEditFirm(task.firm);
    setEditCategory(task.category);
    setEditAssignees(task.assignees);
    setEditRemarks(task.remarks);
    setEditPriority(task.priority);
    setEditDueDate(task.dueDate);
    setEditOwner(task.owner);
    setEditPhotos(task.photoUrl ? task.photoUrl.split('|') : []);
    setModalError(null);
    setShowEditModal(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    if (!editTitle || !editFirm || !editCategory || !editDueDate || !editOwner || editAssignees.length === 0) {
      setModalError('Please fill out all required fields: Task Name, Customer Name, Category, Due Date, Owner, and Assignee.');
      return;
    }
    if (editDueDate < todayStr) {
      setModalError(`Due Date must be greater than or equal to today (${formatDate(todayStr)}).`);
      return;
    }
    const updated: SimpleTask = {
      ...editingTask,
      title: editTitle,
      firm: editFirm,
      category: editCategory,
      assignees: editAssignees,
      remarks: editRemarks || '',
      priority: editPriority,
      dueDate: editDueDate,
      owner: editOwner,
      photoUrl: editPhotos.join('|') || editingTask.photoUrl,
    };
    onEditTask(updated);
    setShowEditModal(false);
    setEditingTask(null);
  };

  const handleDeleteClick = (taskId: string) => {
    setDeletingTaskId(taskId);
  };

  const handleOpenHistory = (taskId: string) => {
    setHistoryTaskId(taskId);
    setShowHistoryModal(true);
  };

  // Toggle assignee checkbox in edit mode
  const handleToggleEditAssignee = (name: string) => {
    if (editAssignees.includes(name)) {
      setEditAssignees(editAssignees.filter(a => a !== name));
    } else {
      setEditAssignees([...editAssignees, name]);
    }
  };

  // Handle task selection for update
  const handleOpenUpdate = (task: SimpleTask) => {
    setSelectedTask(task);
    const allowedStatuses = statuses
      .map(s => s.name)
      .filter(name => name.toLowerCase() === 'in progress' || name.toLowerCase() === 'completed');
    const initialStatus = allowedStatuses.includes(task.status)
      ? task.status
      : (allowedStatuses[0] || 'In Progress');
    setUpdateStatus(initialStatus);
    setUpdateRemarks('');
    setUpdateMinutes('');
    setUpdatePhoto('');
    setUpdatePhotos([]);
    setUpdateNextActionDate(task.nextActionDate || '');
    setShowUpdateModal(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newFirm || !newCategory || !newDueDate || newAssignees.length === 0 || !newOwner) {
      setModalError('Please fill out all required fields: Task Name, Customer Name, Category, Due Date, Owner, and Assignee.');
      return;
    }

    // Validation: In add task form, due date validation should be greater than or equal to today
    if (newDueDate < todayStr) {
      setModalError(`Due Date must be greater than or equal to today (${formatDate(todayStr)}).`);
      return;
    }

    const taskObj: SimpleTask = {
      id: 'T' + (tasks.length + 1),
      date: todayStr,
      title: newTitle,
      firm: newFirm,
      owner: newOwner,
      category: newCategory,
      assignees: newAssignees,
      remarks: newRemarks || '',
      priority: newPriority,
      dueDate: newDueDate,
      status: statuses[0]?.name || 'Not Yet Started',
      lastUpdateDate: todayStr + ' 12:00',
      lastUpdateRemarks: '',
      photoUrl: taskPhotos.length > 0 ? taskPhotos.join('|') : undefined,
      multiplePhotos: taskPhotos,
    };

    onAddTask(taskObj);

    // Reset form
    setNewTitle('');
    setNewFirm('');
    setNewCategory('');
    setNewAssignees([]);
    setNewRemarks('');
    setNewPriority('Medium');
    setNewDueDate('');
    setNewOwner(currentUser.name);
    setTaskPhotos([]);
    setShowCreateModal(false);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !updateStatus) return;

    // Validation: Next Action date in update form should be greater than today
    if (updateStatus !== 'Completed' && updateNextActionDate) {
      if (updateNextActionDate <= todayStr) {
        setModalError(`Next Action Date must be greater than today (${formatDate(todayStr)}).`);
        return;
      }
    }

    onUpdateTask(
      selectedTask.id, 
      updateStatus, 
      updateRemarks || 'Status updated.', 
      currentUser.name,
      updatePhoto || undefined,
      updateMinutes || undefined,
      updatePhotos,
      updateStatus !== 'Completed' ? (updateNextActionDate || undefined) : undefined
    );
    setShowUpdateModal(false);
    setSelectedTask(null);
  };

  // Checkbox toggle helper
  const handleToggleAssignee = (name: string) => {
    if (newAssignees.includes(name)) {
      setNewAssignees(newAssignees.filter(a => a !== name));
    } else {
      setNewAssignees([...newAssignees, name]);
    }
  };

  // Filter & search implementation
  const filteredTasks = tasks.filter(task => {
    // Role level filtering - Employee sees only assigned tasks
    if (currentRole === 'Employee') {
      const isAssigned = task.assignees.includes(currentUser.name);
      if (!isAssigned) return false;
    }

    // Assignee filter input (only for Admin)
    if (isAdmin && filterAssignee !== 'All' && (!task.assignees || !task.assignees.includes(filterAssignee))) {
      return false;
    }

    // Text search (Task or Customer)
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          task.firm.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;

    // left menu 'Pending Tasks' and 'CategoryWise' (Department-wise Pending) filters
    if (activeView === 'EmployeeWisePending' || activeView === 'CategoryWise') {
      const statusLower = (task.status || '').trim().toLowerCase();
      if (
        statusLower === 'completed' ||
        statusLower === 'done' ||
        statusLower.includes('completed') ||
        statusLower.includes('closed') ||
        statusLower.includes('finished')
      ) {
        return false;
      }
    }

    // Filters Dropdowns
    if (filterCategory !== 'All' && task.category !== filterCategory) return false;
    if (filterPriority !== 'All' && task.priority !== filterPriority) return false;
    if (filterStatus !== 'All') {
      const isTaskCompleted = (s: string) => {
        const st = (s || '').trim().toLowerCase();
        return st === 'completed' || st === 'done' || st.includes('completed') || st.includes('closed') || st.includes('finished');
      };
      const isTaskInProgress = (s: string) => {
        const st = (s || '').trim().toLowerCase();
        return st.includes('progress') || st === 'working' || st === 'ongoing';
      };
      const isTaskNotStarted = (s: string) => {
        const st = (s || '').trim().toLowerCase();
        return st.includes('not yet started') || st === 'pending' || st === 'new' || (!isTaskCompleted(s) && !isTaskInProgress(s));
      };

      if (filterStatus === 'Pending') {
        if (isTaskCompleted(task.status)) return false;
      } else if (filterStatus === 'Completed') {
        if (!isTaskCompleted(task.status)) return false;
      } else if (filterStatus === 'Overdue') {
        const isTaskOverdue = !isTaskCompleted(task.status) && task.dueDate < todayStr;
        if (!isTaskOverdue) return false;
      } else if (filterStatus === 'Due Today') {
        const isDueToday = !isTaskCompleted(task.status) && task.dueDate === todayStr;
        if (!isDueToday) return false;
      } else if (filterStatus === 'Not Yet Started') {
        if (!isTaskNotStarted(task.status)) return false;
      } else if (filterStatus === 'In Progress') {
        if (!isTaskInProgress(task.status)) return false;
      } else if (task.status !== filterStatus) {
        return false;
      }
    }

    // Date Range Filters
    if (filterStartDate && task.date < filterStartDate) return false;
    if (filterEndDate && task.date > filterEndDate) return false;

    // Last Update Date Range Filters
    if (filterUpdateStartDate && (!task.lastUpdateDate || task.lastUpdateDate.substring(0, 10) < filterUpdateStartDate)) return false;
    if (filterUpdateEndDate && (!task.lastUpdateDate || task.lastUpdateDate.substring(0, 10) > filterUpdateEndDate)) return false;

    return true;
  });

  // Dynamic sorting for the standard Tasks List
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const factor = taskSort.dir === 'asc' ? 1 : -1;
    const valA = a[taskSort.key as keyof SimpleTask] || '';
    const valB = b[taskSort.key as keyof SimpleTask] || '';

    let res = 0;
    if (taskSort.key === 'id') {
      const numA = parseInt(String(valA).replace(/\D/g, ''), 10);
      const numB = parseInt(String(valB).replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
        res = numA - numB;
      } else {
        res = String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' });
      }
    } else if (['date', 'lastUpdateDate', 'createdAt', 'dueDate', 'nextActionDate'].includes(taskSort.key)) {
      const timeA = new Date(String(valA)).getTime() || 0;
      const timeB = new Date(String(valB)).getTime() || 0;
      res = timeA - timeB;
    } else if (Array.isArray(valA) && Array.isArray(valB)) {
      res = valA.join(', ').localeCompare(valB.join(', '), undefined, { numeric: true, sensitivity: 'base' });
    } else if (typeof valA === 'string' && typeof valB === 'string') {
      res = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
    } else {
      res = String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' });
    }

    if (res !== 0) return factor * res;

    // Fallback: compare by numeric id descending so latest created task comes first
    const idA = parseInt(String(a.id || '').replace(/\D/g, ''), 10);
    const idB = parseInt(String(b.id || '').replace(/\D/g, ''), 10);
    if (!isNaN(idA) && !isNaN(idB)) {
      return idB - idA;
    }
    return String(b.id || '').localeCompare(String(a.id || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

  // Dynamic sorting for the action logs
  const filteredActionLogs = logs.filter(l => {
    // Exclude task creation entries from action log
    const rem = (l.remarks || '').trim().toLowerCase();
    const st = (l.status || '').trim().toLowerCase();
    if (
      rem === 'task created.' ||
      rem === 'task created' ||
      rem === 'task created and assigned.' ||
      rem === 'task initialized and assigned.' ||
      rem === 'task assigned to employees.' ||
      rem.includes('generated automatically from recurring') ||
      rem.includes('bulk uploaded') ||
      rem.includes('initialization') ||
      st === 'create' ||
      st === 'created'
    ) {
      return false;
    }

    // Role level check: if Employee, only see logs for tasks assigned to them or updated by them
    if (currentRole === 'Employee') {
      const task = tasks.find(t => t.id === l.taskId);
      const isAssignee = task?.assignees?.includes(currentUser.name);
      const isUpdater = l.updatedBy === currentUser.name;
      if (!isAssignee && !isUpdater) return false;
    }

    // Search filter
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      const task = tasks.find(t => t.id === l.taskId);
      const matchSearch =
        (l.updatedBy || '').toLowerCase().includes(query) ||
        (l.status || '').toLowerCase().includes(query) ||
        (l.remarks || '').toLowerCase().includes(query) ||
        (l.taskId || '').toLowerCase().includes(query) ||
        (task?.title || '').toLowerCase().includes(query) ||
        (task?.owner || '').toLowerCase().includes(query) ||
        (task?.firm || '').toLowerCase().includes(query);
      if (!matchSearch) return false;
    }

    // Department filter
    if (filterCategory && filterCategory !== 'All') {
      const task = tasks.find(t => t.id === l.taskId);
      if (task?.category !== filterCategory) return false;
    }

    // Status filter
    if (filterStatus && filterStatus !== 'All') {
      if (l.status !== filterStatus) return false;
    }

    // Employee/Assignee filter
    if (filterAssignee && filterAssignee !== 'All') {
      const task = tasks.find(t => t.id === l.taskId);
      if (!task?.assignees?.includes(filterAssignee) && l.updatedBy !== filterAssignee) return false;
    }

    // Update Date filter
    if (filterUpdateStartDate) {
      const logDate = l.updateDate ? l.updateDate.split(' ')[0] : '';
      if (logDate && logDate < filterUpdateStartDate) return false;
    }
    if (filterUpdateEndDate) {
      const logDate = l.updateDate ? l.updateDate.split(' ')[0] : '';
      if (logDate && logDate > filterUpdateEndDate) return false;
    }

    return true;
  });

  const sortedLogs = [...filteredActionLogs].sort((a, b) => {
    const factor = logSort.dir === 'asc' ? 1 : -1;
    const taskA = tasks.find(t => t.id === a.taskId);
    const taskB = tasks.find(t => t.id === b.taskId);
    
    let valA = '';
    let valB = '';

    if (logSort.key === 'title') {
      valA = taskA?.title || '';
      valB = taskB?.title || '';
    } else if (logSort.key === 'owner') {
      valA = taskA?.owner || '';
      valB = taskB?.owner || '';
    } else {
      valA = String(a[logSort.key as keyof SimpleTaskActionLog] || '');
      valB = String(b[logSort.key as keyof SimpleTaskActionLog] || '');
    }

    let res = 0;
    if (logSort.key === 'updateDate') {
      const timeA = new Date(String(valA)).getTime() || 0;
      const timeB = new Date(String(valB)).getTime() || 0;
      res = timeA - timeB;
    } else {
      res = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
    }

    if (res !== 0) return factor * res;

    const timeA = new Date(String(a.updateDate)).getTime() || 0;
    const timeB = new Date(String(b.updateDate)).getTime() || 0;
    return timeB - timeA;
  });

  // Pagination slicing (20, 30, 50, 100, 150 rows option)
  const paginatedLogs = sortedLogs.slice((logsCurrentPage - 1) * logsPageSize, logsCurrentPage * logsPageSize);
  const paginatedTasks = sortedTasks.slice((tasksCurrentPage - 1) * tasksPageSize, tasksCurrentPage * tasksPageSize);

  const handleExportCSV = () => {
    if (activeView === 'Logs') {
      if (sortedLogs.length === 0) {
        if (triggerToast) triggerToast('No logs available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Timestamp', 'Task Name', 'Task Owner', 'Status Updated', 'Next Action Date', 'Assigned Operator', 'Update Remarks'];
      const rows = sortedLogs.map((log, index) => {
        const t = tasks.find(item => item.id === log.taskId);
        return [
          index + 1,
          log.updateDate || '',
          t?.title || log.taskId || '',
          t?.owner || '',
          log.status || '',
          log.nextActionDate || '',
          log.updatedBy || '',
          log.remarks || ''
        ];
      });
      exportToCSV(`Task_Action_Logs_Export_${new Date().toISOString().split('T')[0]}`, headers, rows);
      if (triggerToast) triggerToast('Logs exported successfully to CSV.');
    } else {
      if (sortedTasks.length === 0) {
        if (triggerToast) triggerToast('No tasks available to export.');
        return;
      }
      const headers = [
        'Sl. No.',
        'Task Name',
        'Priority',
        'Notes/Remarks',
        'Category',
        'Task Date',
        'Customer',
        'Due Date',
        'Owner',
        'Assignees',
        'Last Update Date',
        'Last Update Remarks',
        'Status'
      ];
      const rows = sortedTasks.map((task, index) => [
        index + 1,
        task.title || '',
        task.priority || '',
        task.remarks || '',
        task.category || '',
        task.date || '',
        task.firm || '',
        task.dueDate || '',
        task.owner || '',
        task.assignees ? task.assignees.join('; ') : '',
        task.lastUpdateDate || '',
        task.lastUpdateRemarks || '',
        task.status || ''
      ]);
      exportToCSV(`Tasks_Report_Export_${new Date().toISOString().split('T')[0]}`, headers, rows);
      if (triggerToast) triggerToast('Tasks list exported successfully to CSV.');
    }
  };

  const handleExportPDF = () => {
    if (activeView === 'Logs') {
      if (sortedLogs.length === 0) {
        if (triggerToast) triggerToast('No logs available to export.');
        return;
      }
      const headers = ['Sl. No.', 'Timestamp', 'Task Name', 'Task Owner', 'Status Updated', 'Next Action Date', 'Assigned Operator', 'Update Remarks'];
      const rows = sortedLogs.map((log, index) => {
        const t = tasks.find(item => item.id === log.taskId);
        return [
          index + 1,
          log.updateDate || '',
          t?.title || log.taskId || '',
          t?.owner || '',
          log.status || '',
          log.nextActionDate || '',
          log.updatedBy || '',
          log.remarks || ''
        ];
      });
      exportToPDF('Simple Tasks Action Logs Report', headers, rows, `Task_Action_Logs_Report_${new Date().toISOString().split('T')[0]}`);
      if (triggerToast) triggerToast('Logs exported successfully to PDF.');
    } else {
      if (sortedTasks.length === 0) {
        if (triggerToast) triggerToast('No tasks available to export.');
        return;
      }
      const headers = [
        'Sl. No.',
        'Task Name',
        'Priority',
        'Notes/Remarks',
        'Category',
        'Task Date',
        'Customer',
        'Due Date',
        'Owner',
        'Assignees',
        'Last Update Date',
        'Last Update Remarks',
        'Status'
      ];
      const rows = sortedTasks.map((task, index) => [
        index + 1,
        task.title || '',
        task.priority || '',
        task.remarks || '',
        task.category || '',
        task.date || '',
        task.firm || '',
        task.dueDate || '',
        task.owner || '',
        task.assignees ? task.assignees.join('; ') : '',
        task.lastUpdateDate || '',
        task.lastUpdateRemarks || '',
        task.status || ''
      ]);
      exportToPDF(`Tasks Directory (${activeView})`, headers, rows, `Tasks_Report_${activeView}_${new Date().toISOString().split('T')[0]}`);
      if (triggerToast) triggerToast('Tasks list exported successfully to PDF.');
    }
  };

  const [isMobile, setIsMobile] = useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const effectiveViewMode = viewMode;

  const renderTaskTable = () => {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-auto min-w-[2000px] w-full border-collapse border border-slate-200 text-xs text-left">
            <thead className="bg-[#1e293b] text-slate-100 font-extrabold text-[10px] uppercase tracking-wider select-none">
              <tr>
                <th className="border border-slate-700 px-4 py-3 text-center uppercase whitespace-normal break-words w-16 font-extrabold select-none">
                  Sl. No.
                </th>
                <th 
                  onClick={() => setTaskSort({ key: 'title', dir: taskSort.key === 'title' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words bg-amber-950/40 text-amber-100 w-80"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Task</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th 
                  onClick={() => setTaskSort({ key: 'priority', dir: taskSort.key === 'priority' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-24"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Priority</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th className="border border-slate-700 px-4 py-3 font-black uppercase whitespace-normal break-words font-mono bg-emerald-950/40 text-emerald-100 w-64">Notes</th>
                <th 
                  onClick={() => setTaskSort({ key: 'category', dir: taskSort.key === 'category' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-nowrap w-28"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>category</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th 
                  onClick={() => setTaskSort({ key: 'date', dir: taskSort.key === 'date' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-nowrap w-28"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Task Date</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th 
                  onClick={() => setTaskSort({ key: 'firm', dir: taskSort.key === 'firm' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-40"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Customer</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th 
                  onClick={() => setTaskSort({ key: 'dueDate', dir: taskSort.key === 'dueDate' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-nowrap w-32"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Due Date</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th className="border border-slate-700 px-4 py-3 font-extrabold text-center uppercase whitespace-normal break-words w-24">Photo</th>
                <th 
                  onClick={() => setTaskSort({ key: 'owner', dir: taskSort.key === 'owner' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-32"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Owner</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </div>
                </th>
                <th className="border border-slate-700 px-4 py-3 font-black uppercase whitespace-normal break-words w-32">Assignees</th>
                <th 
                  onClick={() => setTaskSort({ key: 'lastUpdateDate', dir: taskSort.key === 'lastUpdateDate' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-indigo-900 transition-colors uppercase whitespace-normal break-words bg-indigo-950/60 text-indigo-100 w-32"
                >
                  <div className="flex items-center space-x-1 justify-between">
                    <span>Update Date</span>
                    <ArrowUpDown className="h-3 w-3 text-indigo-300 shrink-0" />
                  </div>
                </th>
                <th className="border border-slate-700 px-4 py-3 font-black uppercase whitespace-normal break-words bg-indigo-100/70 text-indigo-950 w-48">Update Remarks</th>
                <th 
                  onClick={() => setTaskSort({ key: 'status', dir: taskSort.key === 'status' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 font-black text-center cursor-pointer hover:bg-indigo-300 transition-colors uppercase whitespace-normal break-words bg-indigo-100/70 text-indigo-950 w-28"
                >
                  <div className="flex items-center space-x-1 justify-center">
                    <span>Update Status</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-indigo-950 shrink-0" />
                  </div>
                </th>
                <th 
                  onClick={() => setTaskSort({ key: 'nextActionDate', dir: taskSort.key === 'nextActionDate' && taskSort.dir === 'asc' ? 'desc' : 'asc' })}
                  className="border border-slate-700 px-4 py-3 font-black text-center cursor-pointer hover:bg-indigo-300 transition-colors uppercase whitespace-normal break-words bg-indigo-100/70 text-indigo-950 w-32 animate-fadeIn"
                >
                  <div className="flex items-center space-x-1 justify-center">
                    <span>Next Action Date</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-indigo-950 shrink-0" />
                  </div>
                </th>
                <th className="border border-slate-700 px-4 py-3 font-black text-center uppercase whitespace-normal break-words bg-indigo-100/70 text-indigo-950 w-28">Update Photo</th>
                <th className="border border-slate-700 px-4 py-3 font-black text-center uppercase whitespace-normal break-words bg-indigo-100/70 text-indigo-950 w-28">Total Minutes</th>
                <th className="md:sticky md:right-0 z-20 border border-slate-700 bg-[#1e293b] px-4 py-3 text-right uppercase whitespace-normal break-words w-28 md:shadow-[-4px_0_4px_-2px_rgba(0,0,0,0.15)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-600 bg-white font-medium">
              {sortedTasks.length === 0 ? (
                <tr>
                  <td colSpan={22} className="border border-slate-200 px-4 py-12 text-center text-slate-400 italic font-semibold">
                    No matching tasks found. Adjust search/filters or create a new task.
                  </td>
                </tr>
              ) : (
                paginatedTasks.map((task, index) => {
                  const matchesCompleted = task.status === 'Completed';
                  const matchesOverdue = !matchesCompleted && task.dueDate < todayStr;
                  const matchesDueToday = !matchesCompleted && task.dueDate === todayStr;

                  return (
                    <tr 
                      key={task.id} 
                      className={`group transition-colors font-semibold text-[11px] ${
                        task.priority === 'High' 
                          ? 'bg-[#E63946]/5 hover:bg-[#E63946]/10' 
                          : task.priority === 'Medium' 
                          ? 'bg-[#F4A261]/5 hover:bg-[#F4A261]/10' 
                          : 'bg-[#2A9D8F]/5 hover:bg-[#2A9D8F]/10'
                      }`}
                    >
                      {/* Sl. No. column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-center text-slate-900 font-bold bg-slate-50/45 w-16">
                        {(tasksCurrentPage - 1) * tasksPageSize + index + 1}
                      </td>

                      {/* Task (Title) column */}
                      <td className="border border-slate-200 px-4 py-3.5 whitespace-normal break-words bg-slate-50/50">
                        <span className="font-extrabold text-slate-900 block text-xs leading-snug">
                          {formatTaskTitle(task.title)}
                        </span>
                      </td>

                      {/* Priority Column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-slate-900 font-bold whitespace-normal break-words text-xs">
                        {task.priority || 'Low'}
                      </td>

                      {/* Notes/Remarks Column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-slate-900 whitespace-normal break-words min-w-[200px]">
                        <div className="leading-relaxed whitespace-pre-wrap break-words font-semibold" title={task.remarks}>{task.remarks || <span className="text-slate-900 italic font-semibold">No details</span>}</div>
                      </td>

                      {/* Category column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-slate-950 font-extrabold whitespace-nowrap">
                        {task.category}
                      </td>

                      {/* Task Date column */}
                      <td className="border border-slate-200 px-4 py-3.5 whitespace-nowrap font-mono text-slate-950 font-extrabold">
                        {formatDate(task.date)}
                      </td>

                      {/* Client column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-slate-950 font-extrabold whitespace-normal break-words">
                        {task.firm}
                      </td>

                      {/* Due Date column */}
                      <td className="border border-slate-200 px-4 py-3.5 whitespace-nowrap">
                        <div className={`inline-flex items-center space-x-1 font-mono font-extrabold ${
                          matchesOverdue ? 'text-rose-600 animate-pulse' : 'text-slate-950'
                        }`}>
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-800" />
                          <span>{formatDate(task.dueDate)}</span>
                        </div>
                      </td>

                      {/* Photo column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-center whitespace-normal break-words">
                        {task.photoUrl ? (
                          <button 
                            type="button" 
                            onClick={() => setViewingPhotoUrl(task.photoUrl!)}
                            className="inline-flex items-center space-x-0.5 hover:scale-110 transition-transform cursor-pointer outline-hidden border-none bg-transparent"
                          >
                            <img 
                              src={task.photoUrl} 
                              alt="Task thumbnail" 
                              className="h-8 w-8 rounded object-cover shadow-xs border border-slate-200" 
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ) : (
                          <span className="text-slate-900 italic text-[10px] font-semibold">No Photo</span>
                        )}
                      </td>

                      {/* Owner column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-slate-950 font-extrabold whitespace-normal break-words">
                        {task.owner}
                      </td>

                      {/* Assignee column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-slate-950 font-extrabold whitespace-normal break-words">
                        {task.assignees && task.assignees.length > 0 ? task.assignees.join(', ') : '-'}
                      </td>

                      {/* Update Date column */}
                      <td className="border border-slate-200 px-4 py-3.5 whitespace-nowrap font-mono text-indigo-950 font-extrabold bg-indigo-50/45 animate-fadeIn">
                        {task.lastUpdateDate ? formatDate(task.lastUpdateDate) : <span className="text-slate-900 italic">-</span>}
                      </td>

                      {/* Update Remarks column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-indigo-950 italic font-bold text-[10.5px] bg-indigo-50/45 whitespace-normal break-words min-w-[180px]" title={getDisplayRemarks(task.lastUpdateRemarks)}>
                        <div className="leading-relaxed whitespace-pre-wrap break-words">{getDisplayRemarks(task.lastUpdateRemarks) || <span className="text-slate-900 italic font-semibold">-</span>}</div>
                      </td>

                      {/* UPDATE STATUS column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-center font-extrabold text-slate-950 whitespace-nowrap bg-indigo-50/45">
                        {task.status}
                      </td>

                      {/* NEXT ACTION DATE column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-center whitespace-nowrap bg-indigo-50/45 font-mono font-extrabold text-indigo-950 animate-fadeIn">
                        {task.nextActionDate ? formatDate(task.nextActionDate) : <span className="text-slate-900 italic font-semibold">-</span>}
                      </td>

                      {/* UPDATE PHOTO column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-center whitespace-nowrap bg-indigo-50/45">
                        {task.lastUpdateMultiplePhotos && task.lastUpdateMultiplePhotos.length > 0 ? (
                          <button 
                            type="button" 
                            onClick={() => setViewingPhotoUrl(task.lastUpdateMultiplePhotos!.join('|'))}
                            className="relative inline-flex items-center hover:scale-110 transition-transform cursor-pointer group outline-hidden border-none bg-transparent"
                          >
                            <img 
                              src={task.lastUpdateMultiplePhotos[0]} 
                              alt="Report thumbnail" 
                              className="h-8 w-8 rounded object-cover shadow-xs border border-indigo-200 bg-white" 
                              referrerPolicy="no-referrer"
                            />
                            {task.lastUpdateMultiplePhotos.length > 1 && (
                              <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[8px] font-extrabold h-4 px-1 rounded-full flex items-center justify-center min-w-4 border border-white z-10 shadow-xs">
                                +{task.lastUpdateMultiplePhotos.length - 1}
                              </span>
                            )}
                          </button>
                        ) : (
                          <span className="text-slate-350 italic text-[10px]">No Photo</span>
                        )}
                      </td>

                      {/* TOTAL MINUTES column */}
                      <td className="border border-slate-200 px-4 py-3.5 text-center whitespace-nowrap bg-indigo-50/45 text-slate-700 font-extrabold font-mono">
                        {(() => {
                          const taskLogs = logs.filter(log => log.taskId === task.id);
                          const totalMins = taskLogs.reduce((acc, log) => acc + parseInt(log.minutes || '0', 10), 0);
                          return totalMins > 0 ? (
                            <span className="inline-flex items-center gap-1 text-indigo-800 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/45 px-1.5 py-0.5 rounded border border-indigo-100 dark:border-indigo-900/40 text-[10px]">
                              <span>⏱️</span>
                              <span>{totalMins} mins</span>
                            </span>
                          ) : (
                            <span className="text-slate-355 italic text-[10px]">-</span>
                          );
                        })()}
                      </td>

                      {/* Interactive System actions button cell */}
                      <td className="md:sticky md:right-0 z-10 border border-slate-200 px-4 py-3.5 text-right whitespace-nowrap md:shadow-[-4px_0_4px_-2px_rgba(0,0,0,0.15)] animate-fadeIn bg-slate-100 group-hover:bg-slate-200/80">
                        <div className="flex items-center justify-end space-x-2">
                          {/* 1. Update Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenUpdate(task)}
                            className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                            title="Update Status / Report Progress"
                          >
                            <CheckSquare className="h-4 w-4" />
                          </button>

                          {/* 2. Edit Button */}
                          <button
                            id={`edit-simple-task-btn-${task.id}`}
                            type="button"
                            onClick={() => handleOpenEdit(task)}
                            className="p-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                            title="Edit Task Details"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          {/* 3. History Button */}
                          <button
                            id={`history-simple-task-btn-${task.id}`}
                            type="button"
                            onClick={() => handleOpenHistory(task.id)}
                            className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                            title="View Action History Logs"
                          >
                            <History className="h-4 w-4" />
                          </button>

                          {/* 4. Delete Button */}
                          <button
                            id={`delete-simple-task-btn-${task.id}`}
                            type="button"
                            onClick={() => handleDeleteClick(task.id)}
                            className="p-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                            title="Delete Task"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div id="simple-tasks-module" className="space-y-6 pb-20">
      {/* Top action and quick search bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
        <div className="relative flex-1">
          <input
            id="simple-task-search-input"
            type="text"
            placeholder=""
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-850"
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="export-csv-btn"
            onClick={handleExportCSV}
            title={`Download CSV (${activeView === 'Logs' ? 'Logs' : 'Tasks'})`}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
          >
            <FileDown className="h-4 w-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            id="export-pdf-btn"
            onClick={handleExportPDF}
            title={`Download PDF (${activeView === 'Logs' ? 'Logs' : 'Tasks'})`}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer select-none"
          >
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">PDF</span>
          </button>

          <button
            id="toggle-filters-btn"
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

          {activeView !== 'Logs' && (
            <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden h-9 bg-slate-50 p-0.5 shadow-3xs">
              <button
                type="button"
                id="view-mode-card-btn"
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
                id="view-mode-table-btn"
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

      {/* Advanced Filters block */}
      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-9 gap-3 bg-slate-100 p-4 rounded-xl border border-slate-200 text-xs text-slate-700 animate-fadeIn">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">category</label>
            <SearchableSelect
              options={['All', ...categories.filter(c => c.isActive).map(c => c.name)]}
              value={filterCategory}
              onChange={val => setFilterCategory(val)}
              placeholder="All Categories"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Priority</label>
            <SearchableSelect
              options={['All', 'High', 'Medium', 'Low']}
              value={filterPriority}
              onChange={val => setFilterPriority(val)}
              placeholder="All Priorities"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status</label>
            <SearchableSelect
              options={['All', 'Pending', 'Due Today', 'Overdue', ...statuses.filter(s => s.isActive).map(s => s.name)]}
              value={filterStatus}
              onChange={val => setFilterStatus(val)}
              placeholder="All Statuses"
            />
          </div>

          {isAdmin && (
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Assignee</label>
              <SearchableSelect
                options={['All', ...activeEmployees.map(u => u.name)]}
                value={filterAssignee}
                onChange={val => setFilterAssignee(val)}
                placeholder="All Staff"
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">From Task Date</label>
            <div className="relative">
              <input
                type="date"
                className="bg-white border border-slate-250 rounded-lg pl-2.5 pr-8 py-1.5 w-full text-xs text-slate-700 h-[34px] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                value={filterStartDate}
                onChange={e => setFilterStartDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">To Task Date</label>
            <div className="relative">
              <input
                type="date"
                className="bg-white border border-slate-250 rounded-lg pl-2.5 pr-8 py-1.5 w-full text-xs text-slate-700 h-[34px] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                value={filterEndDate}
                onChange={e => setFilterEndDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">From Update Date</label>
            <div className="relative">
              <input
                type="date"
                className="bg-white border border-slate-250 rounded-lg pl-2.5 pr-8 py-1.5 w-full text-xs text-slate-700 h-[34px] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                value={filterUpdateStartDate}
                onChange={e => setFilterUpdateStartDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">To Update Date</label>
            <div className="relative">
              <input
                type="date"
                className="bg-white border border-slate-250 rounded-lg pl-2.5 pr-8 py-1.5 w-full text-xs text-slate-700 h-[34px] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                value={filterUpdateEndDate}
                onChange={e => setFilterUpdateEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterCategory('All');
                setFilterPriority('All');
                setFilterStatus('All');
                setFilterAssignee('All');
                setFilterStartDate('');
                setFilterEndDate('');
                setFilterUpdateStartDate('');
                setFilterUpdateEndDate('');
              }}
              className="px-3 py-2 border border-indigo-200 text-indigo-750 bg-indigo-100 hover:bg-indigo-200 text-xs font-bold rounded-lg cursor-pointer w-full text-center transition-colors min-h-[34px]"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}

      {/* Main Grid display of automated schedules */}
      {activeView === 'Logs' ? (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">

          <div className="overflow-x-auto">
            <table className="table-auto min-w-full w-full border-collapse border border-slate-200 text-xs text-left">
              <thead className="bg-[#1e293b] text-slate-100 font-bold select-none text-[10px] uppercase">
                <tr>
                  <th className="border border-slate-700 px-4 py-3 text-center uppercase whitespace-normal break-words w-16 font-extrabold select-none shrink-0">
                    Sl. No.
                  </th>
                  <th 
                    onClick={() => setLogSort({ key: 'updateDate', dir: logSort.key === 'updateDate' && logSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-40"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Timestamp</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setLogSort({ key: 'title', dir: logSort.key === 'title' && logSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-80 min-w-[280px]"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Task Name</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-300 shrink-0" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setLogSort({ key: 'owner', dir: logSort.key === 'owner' && logSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-44"
                  >
                    <div className="flex items-center space-x-1 justify-between">
                      <span>Task Owner</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 shrink-0" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setLogSort({ key: 'status', dir: logSort.key === 'status' && logSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-36"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Status Updated</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setLogSort({ key: 'nextActionDate', dir: logSort.key === 'nextActionDate' && logSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-36 animate-fadeIn"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Next Action Date</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th 
                    onClick={() => setLogSort({ key: 'updatedBy', dir: logSort.key === 'updatedBy' && logSort.dir === 'asc' ? 'desc' : 'asc' })}
                    className="border border-slate-700 px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors uppercase whitespace-normal break-words w-44"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Assigned Operator</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="border border-slate-700 px-4 py-3 uppercase whitespace-normal break-words">Update REMARKS</th>
                  <th className="border border-slate-700 px-4 py-3 text-center uppercase w-28 whitespace-normal break-words">UPDATED PHOTO</th>
                  <th className="border border-slate-700 px-4 py-3 text-right uppercase w-24 whitespace-normal break-words">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-900 font-semibold bg-white animate-fadeIn">
                {sortedLogs.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="border border-slate-200 px-4 py-8 text-center text-slate-800 font-bold italic">No action updates recorded.</td>
                  </tr>
                ) : (
                  paginatedLogs.map((log, index) => {
                    const parentTask = tasks.find(t => t.id === log.taskId);
                    return (
                      <tr key={index} className="hover:bg-slate-50 transition-colors font-semibold">
                        <td className="border border-slate-200 px-4 py-3 text-center text-slate-950 font-extrabold bg-slate-50/45 w-16">{(logsCurrentPage - 1) * logsPageSize + index + 1}</td>
                        <td className="border border-slate-200 px-4 py-3 font-mono text-[11px] text-slate-950 font-bold whitespace-normal break-words">{formatDate(log.updateDate)}</td>
                        <td className="border border-slate-200 px-4 py-3 whitespace-normal break-words">
                          {parentTask ? (
                            <div className="font-extrabold text-slate-950 text-xs leading-snug">{parentTask.title}</div>
                          ) : (
                            <span className="text-slate-950 font-bold font-mono">{log.taskId || '-'}</span>
                          )}
                        </td>
                        <td className="border border-slate-200 px-4 py-3 text-slate-950 font-extrabold whitespace-normal break-words">
                          {parentTask?.owner || <span className="text-slate-900 italic font-semibold">-</span>}
                        </td>
                        <td className="border border-slate-200 px-4 py-3 whitespace-normal break-words">
                          <span className="px-2 py-0.5 rounded text-[10px] uppercase font-black bg-indigo-50 text-indigo-950 border border-indigo-200">
                            {log.status}
                          </span>
                        </td>
                        <td className="border border-slate-200 px-4 py-3 font-mono text-[11px] text-indigo-950 font-extrabold whitespace-nowrap animate-fadeIn">
                          {log.nextActionDate ? formatDate(log.nextActionDate) : <span className="text-slate-900 italic font-semibold">-</span>}
                        </td>
                        <td className="border border-slate-200 px-4 py-3 text-slate-950 font-extrabold whitespace-normal break-words">{log.updatedBy}</td>
                        <td className="border border-slate-200 px-4 py-3 text-slate-950 italic font-semibold whitespace-normal break-words" title={log.remarks}>
                          <div>{log.remarks}</div>
                          {log.minutes && (
                            <div className="mt-1">
                              <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-950 border border-amber-300 font-extrabold px-1.5 py-0.5 rounded">
                                ⏱️ {log.minutes} mins
                              </span>
                            </div>
                          )}
                        </td>
                      <td className="border border-slate-200 px-4 py-3 text-center">
                        {log.updateMultiplePhotos && log.updateMultiplePhotos.length > 0 ? (
                          <button 
                             type="button" 
                             onClick={() => setViewingPhotoUrl(log.updateMultiplePhotos!.join('|'))}
                             className="relative inline-flex items-center outline-hidden hover:scale-105 transition-transform"
                          >
                            <img 
                              src={log.updateMultiplePhotos[0]} 
                              alt="Upload preview" 
                              className="h-7 w-7 rounded object-cover shadow-xs border border-indigo-200 bg-white"
                              referrerPolicy="no-referrer"
                            />
                            {log.updateMultiplePhotos.length > 1 && (
                              <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[8px] font-extrabold h-4 px-1 rounded-full flex items-center justify-center min-w-4 border border-white z-10 shadow-xs">
                                +{log.updateMultiplePhotos.length - 1}
                              </span>
                            )}
                          </button>
                        ) : log.updatePhotoUrl ? (
                          <button 
                             type="button" 
                             onClick={() => setViewingPhotoUrl(log.updatePhotoUrl!)}
                             className="inline-flex items-center space-x-1 outline-hidden hover:scale-105 transition-transform"
                          >
                            <img 
                              src={log.updatePhotoUrl} 
                              alt="Upload preview" 
                              className="h-7 w-7 rounded object-cover shadow-xs border border-indigo-200"
                              referrerPolicy="no-referrer"
                            />
                            <Eye className="h-3.5 w-3.5 text-indigo-600" />
                          </button>
                        ) : (
                          <span className="text-slate-355 italic">-</span>
                        )}
                      </td>
                      <td className="border border-slate-200 px-4 py-3 text-right">
                        {onDeleteLog && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Are you sure you want to permanently delete this task log entry?')) {
                                onDeleteLog(log.id);
                              }
                            }}
                            className="bg-rose-100 hover:bg-rose-200 text-rose-700 p-1 rounded hover:scale-105 transition-transform cursor-pointer inline-flex items-center"
                            title="Delete Log Entry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination 
            currentPage={logsCurrentPage} 
            totalItems={sortedLogs.length} 
            pageSize={logsPageSize} 
            onPageChange={setLogsCurrentPage} 
            onPageSizeChange={(sz) => { setLogsPageSize(sz); setLogsCurrentPage(1); }}
          />
        </div>
      ) : effectiveViewMode === 'table' ? (
        <div id="simple-tasks-table-wrapper" className="space-y-4 animate-fadeIn">
          {renderTaskTable()}
          <Pagination 
            currentPage={tasksCurrentPage} 
            totalItems={sortedTasks.length} 
            pageSize={tasksPageSize} 
            onPageChange={setTasksCurrentPage} 
            onPageSizeChange={(sz) => { setTasksPageSize(sz); setTasksCurrentPage(1); }}
          />
        </div>
      ) : activeView === 'EmployeeWisePending' ? (
        <div id="simple-pending-tasks-grouped" className="space-y-6">
          {(() => {
            // Group our sortedTasks by assignee name.
            // Since a task can have multiple assignees, it can appear under each assigned employee's group.
            const pendingGrouped: Record<string, SimpleTask[]> = {};
            sortedTasks.forEach(task => {
              const people = new Set<string>();
              if (task.assignees && Array.isArray(task.assignees)) {
                task.assignees.forEach(a => { if (a && a.trim()) people.add(a.trim()); });
              }
              if (people.size === 0) {
                people.add('Unassigned');
              }

              people.forEach(asn => {
                if (filterAssignee !== 'All' && asn !== filterAssignee) {
                  return;
                }
                if (!pendingGrouped[asn]) {
                  pendingGrouped[asn] = [];
                }
                pendingGrouped[asn].push(task);
              });
            });

            const pendingAssignees = Object.keys(pendingGrouped).sort();

            if (pendingAssignees.length === 0) {
              return (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 font-semibold shadow-3xs animate-fade-in">
                  No pending tasks found.
                </div>
              );
            }

            return pendingAssignees.map(asn => {
              const asnTasks = pendingGrouped[asn];
              return (
                <div key={asn} className="bg-white dark:bg-white rounded-xl border-2 border-slate-700 dark:border-slate-700 shadow-3xs p-3 sm:p-5 space-y-4 animate-fade-in">
                  {/* Assignee Title Banner */}
                  <div className="flex items-center pb-3 border-b border-slate-100 justify-between">
                    <div className="flex items-center">
                      <span className="text-xs font-black block text-blue-600 uppercase tracking-wide">{asn}</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-50 border border-indigo-100/30 text-[10.5px] font-extrabold text-indigo-755 leading-none shadow-3xs uppercase font-mono">
                      {asnTasks.length} {asnTasks.length === 1 ? 'Pending Task' : 'Pending Tasks'}
                    </span>
                  </div>
                  {/* Simplified task list for Pending Assignee view */}
                  <div className="space-y-2">
                    {asnTasks.map(task => {
                      const priBg = task.priority === 'High' 
                        ? 'bg-[#E63946]/5 border-[#E63946]/35 hover:bg-[#E63946]/10 hover:border-[#E63946]' 
                        : task.priority === 'Medium'
                        ? 'bg-[#F4A261]/5 border-[#F4A261]/35 hover:bg-[#F4A261]/10 hover:border-[#F4A261]'
                        : 'bg-[#2A9D8F]/5 border-[#2A9D8F]/35 hover:bg-[#2A9D8F]/10 hover:border-[#2A9D8F]';
                      
                      const textPri = task.priority === 'High'
                        ? 'text-[#E63946]'
                        : task.priority === 'Medium'
                        ? 'text-[#b25b18]'
                        : 'text-[#2A9D8F]';

                      return (
                        <div 
                          key={task.id} 
                          onClick={() => {
                            setGridDetailsTask(task);
                            setShowGridDetailsModal(true);
                          }}
                          className={`p-3 border rounded-lg transition-all flex items-center justify-between text-xs cursor-pointer group shadow-2xs ${priBg}`}
                        >
                           <div className="flex flex-col gap-1 min-w-0 flex-1 pr-2">
                             <span className={`font-extrabold transition-colors leading-snug text-[13px] ${textPri}`}>{formatTaskTitle(task.title)}</span>
                             <div className="flex flex-wrap items-center gap-2">
                               {task.firm && (
                                 <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 uppercase tracking-wide">
                                   <Briefcase className="h-3 w-3 shrink-0 text-slate-400" />
                                   {task.firm}
                                 </span>
                               )}
                               {task.category && (
                                 <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 uppercase tracking-wide">
                                   <Layers className="h-3 w-3 shrink-0 text-emerald-500" />
                                   {task.category}
                                 </span>
                               )}
                             </div>
                           </div>
                           <div className="flex flex-col items-end gap-1 shrink-0">
                             {task.dueDate ? (
                               <span className="text-[10px] font-black text-rose-650 dark:text-rose-450 font-mono tracking-wide uppercase">
                                 Due: {formatDate(task.dueDate)}
                               </span>
                             ) : (
                               <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 font-mono tracking-wide uppercase">
                                 No Due Date
                               </span>
                             )}
                             <button 
                               onClick={(e) => {
                                 e.stopPropagation();
                                 handleOpenUpdate(task);
                               }} 
                               className="px-2.5 py-1 bg-blue-600 border border-blue-600 text-white rounded-md font-extrabold hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600 dark:text-white dark:hover:bg-blue-500 transition-colors cursor-pointer text-[11px] shadow-3xs"
                             >
                               Update
                             </button>
                           </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}
          <Pagination 
            currentPage={tasksCurrentPage} 
            totalItems={sortedTasks.length} 
            pageSize={tasksPageSize} 
            onPageChange={setTasksCurrentPage} 
            onPageSizeChange={(sz) => { setTasksPageSize(sz); setTasksCurrentPage(1); }}
          />
        </div>
      ) : activeView === 'CategoryWise' ? (
        <div id="simple-category-wise-tasks-grouped" className="space-y-6">
          {(() => {
            const categoryGrouped: Record<string, SimpleTask[]> = {};
            sortedTasks.forEach(task => {
              const cat = task.category || 'Uncategorized';
              if (!categoryGrouped[cat]) {
                categoryGrouped[cat] = [];
              }
              categoryGrouped[cat].push(task);
            });

            const categoriesSorted = Object.keys(categoryGrouped).sort();

            if (categoriesSorted.length === 0) {
              return (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 font-semibold shadow-3xs animate-fade-in">
                  No pending tasks found.
                </div>
              );
            }

            return categoriesSorted.map(cat => {
              const catTasks = categoryGrouped[cat];
              return (
                <div key={cat} className="bg-white dark:bg-white rounded-xl border-2 border-slate-700 dark:border-slate-700 shadow-3xs p-3 sm:p-5 space-y-4 animate-fade-in">
                  {/* Category Title Banner */}
                  <div className="flex items-center pb-3 border-b border-slate-100 justify-between">
                    <div className="flex items-center">
                      <span className="text-xs font-black block text-emerald-600 uppercase tracking-wide">{cat}</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-100/30 text-[10.5px] font-extrabold text-emerald-755 leading-none shadow-3xs uppercase font-mono">
                      {catTasks.length} {catTasks.length === 1 ? 'Pending Task' : 'Pending Tasks'}
                    </span>
                  </div>
                  {/* Simplified task list for Category view */}
                  <div className="space-y-2">
                    {catTasks.map(task => {
                      const priBg = task.priority === 'High' 
                        ? 'bg-[#E63946]/5 border-[#E63946]/35 hover:bg-[#E63946]/10 hover:border-[#E63946]' 
                        : task.priority === 'Medium'
                        ? 'bg-[#F4A261]/5 border-[#F4A261]/35 hover:bg-[#F4A261]/10 hover:border-[#F4A261]'
                        : 'bg-[#2A9D8F]/5 border-[#2A9D8F]/35 hover:bg-[#2A9D8F]/10 hover:border-[#2A9D8F]';
                      
                      const textPri = task.priority === 'High'
                        ? 'text-[#E63946]'
                        : task.priority === 'Medium'
                        ? 'text-[#b25b18]'
                        : 'text-[#2A9D8F]';

                      return (
                        <div 
                          key={task.id} 
                          onClick={() => {
                            setGridDetailsTask(task);
                            setShowGridDetailsModal(true);
                          }}
                          className={`p-3 border rounded-lg transition-all flex items-center justify-between text-xs cursor-pointer group shadow-2xs ${priBg}`}
                        >
                           <div className="flex flex-col gap-1 min-w-0 flex-1 pr-2">
                             <span className={`font-extrabold transition-colors leading-snug text-[13px] ${textPri}`}>{formatTaskTitle(task.title)}</span>
                             <div className="flex flex-wrap items-center gap-2">
                               {task.firm && (
                                 <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 uppercase tracking-wide">
                                   <Briefcase className="h-3 w-3 shrink-0 text-slate-400" />
                                   {task.firm}
                                 </span>
                               )}
                               {task.assignees && task.assignees.length > 0 && (
                                 <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 uppercase tracking-wide">
                                   <UserIcon className="h-3 w-3 shrink-0 text-blue-500" />
                                   {task.assignees.join(', ')}
                                 </span>
                               )}
                             </div>
                           </div>
                           <div className="flex flex-col items-end gap-1 shrink-0">
                             {task.dueDate ? (
                               <span className="text-[10px] font-black text-rose-650 dark:text-rose-450 font-mono tracking-wide uppercase">
                                 Due: {formatDate(task.dueDate)}
                               </span>
                             ) : (
                               <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 font-mono tracking-wide uppercase">
                                 No Due Date
                               </span>
                             )}
                             <button 
                               onClick={(e) => {
                                 e.stopPropagation();
                                 handleOpenUpdate(task);
                               }} 
                               className="px-2.5 py-1 bg-blue-600 border border-blue-600 text-white rounded-md font-extrabold hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600 dark:text-white dark:hover:bg-blue-500 transition-colors cursor-pointer text-[11px] shadow-3xs"
                             >
                               Update
                             </button>
                           </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}
          <Pagination 
            currentPage={tasksCurrentPage} 
            totalItems={sortedTasks.length} 
            pageSize={tasksPageSize} 
            onPageChange={setTasksCurrentPage} 
            onPageSizeChange={(sz) => { setTasksPageSize(sz); setTasksCurrentPage(1); }}
          />
        </div>
      ) : (
        <div id="all-tasks-content-wrapper" className="space-y-4">
          <div>
              {sortedTasks.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 font-semibold shadow-3xs">
                  No matching tasks found. Adjust search/filters or create a new task.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-medium">
                  {paginatedTasks.map((task, idx) => {
                    const matchesCompleted = task.status === 'Completed';
                    const matchesOverdue = !matchesCompleted && task.dueDate < todayStr;
                    const matchesDueToday = !matchesCompleted && task.dueDate === todayStr;

                    return (
                      <div
                        key={task.id}
                        className={`p-3 sm:p-4 rounded-xl border-2 flex flex-col justify-between gap-3 transition-all relative shadow-sm ${
                          task.priority === 'High' 
                            ? 'bg-rose-50/60 border-rose-600 hover:border-rose-700 shadow-rose-100/50' 
                            : task.priority === 'Medium' 
                            ? 'bg-amber-50/60 border-amber-600 hover:border-amber-700 shadow-amber-100/50' 
                            : 'bg-emerald-50/60 border-teal-600 hover:border-teal-700 shadow-teal-100/50'
                        }`}
                      >
                        {/* Card Header: Task Title */}
                        <div className="border-b border-slate-200/80 pb-2">
                          <h3 className="font-extrabold text-slate-900 block text-sm leading-snug">
                            {formatTaskTitle(task.title)}
                          </h3>
                        </div>

                        {/* Category, Due Date & Assignees in same line */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-900 font-bold py-1 border-b border-slate-100 select-none">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-150 text-indigo-900 text-[10px] font-black uppercase shrink-0">
                            {task.category}
                          </span>
                          <span className="text-slate-300 shrink-0">•</span>
                          <span className={`inline-flex items-center gap-1 font-mono font-bold shrink-0 ${matchesOverdue ? 'text-rose-600' : 'text-slate-900'}`}>
                            <Calendar className="h-3.5 w-3.5" />
                            <span>Due: {formatDate(task.dueDate)}</span>
                            {matchesOverdue && <span className="text-[8px] bg-rose-50 border border-rose-100 px-0.5 rounded text-rose-700 font-extrabold ml-0.5 animate-pulse">LATE</span>}
                          </span>
                          <span className="text-slate-300 shrink-0">•</span>
                          <span className="inline-flex items-center gap-1 text-slate-900 font-bold shrink-0">
                            <Users className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            <span>Assignee: {task.assignees && task.assignees.length > 0 ? task.assignees.join(', ') : <span className="italic text-slate-800 font-normal">None</span>}</span>
                          </span>
                        </div>

                        {/* Notes / Remarks */}
                        {task.remarks && task.remarks.trim() !== '' && (
                          <div className="text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-200 text-slate-900 leading-snug whitespace-pre-wrap break-words font-medium">
                            <span className="font-extrabold text-[9px] uppercase text-slate-900 block tracking-wider mb-0.5">Notes:</span>
                            {task.remarks}
                          </div>
                        )}

                        {/* Actions Bottom Bar */}
                        <div className="border-t border-slate-200 pt-2 flex items-center justify-end gap-1 mt-auto bg-slate-50/50 -mx-4 -mb-4 px-3.5 py-2.5 rounded-b-xl">
                          <div className="flex items-center space-x-2 z-10">
                            {/* 1. Update Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenUpdate(task)}
                              className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                              title="Update Status / Report Progress"
                            >
                              <CheckSquare className="h-4 w-4" />
                            </button>

                            {/* 2. Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(task)}
                              className="p-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                              title="Edit Task Details"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            {/* 3. History Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(task.id)}
                              className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                              title="View Action History Logs"
                            >
                              <History className="h-4 w-4" />
                            </button>

                            {/* 4. Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(task.id)}
                              className="p-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs border border-transparent"
                              title="Delete Task"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
      
      <Pagination 
        currentPage={tasksCurrentPage} 
        totalItems={sortedTasks.length} 
        pageSize={tasksPageSize} 
        onPageChange={setTasksCurrentPage} 
        onPageSizeChange={(sz) => { setTasksPageSize(sz); setTasksCurrentPage(1); }}
      />
    </div>
  )}

      {/* Full-screen Interactive Image Viewer Modal */}
      {viewingPhotoUrl && (
        <div className="fixed inset-0 bg-slate-950/85 flex items-center justify-center p-4 z-55 backdrop-blur-xs">
          <div className="relative max-w-2xl w-full bg-slate-900 rounded-xl overflow-hidden shadow-2xl p-4 border border-slate-700 flex flex-col justify-between">
            <button 
              onClick={() => {
                setViewingPhotoUrl(null);
                setViewingPhotoIndex(0);
              }}
              className="absolute top-4 right-4 bg-slate-950/70 hover:bg-slate-950 text-white rounded-full p-2 cursor-pointer transition-colors z-10"
              aria-label="Close photo view"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center justify-center min-h-[300px] h-[55vh] relative px-10 mt-6 select-none">
              <img 
                src={viewingPhotoUrl} 
                alt="Full review illustration" 
                className="max-w-full max-h-[50vh] object-contain rounded-lg shadow-md"
                referrerPolicy="no-referrer"
              />
            </div>
            
            <div className="mt-4 flex flex-col items-center">
              <div className="text-center text-xs text-slate-300 font-semibold font-mono">
                Management Action Media Verification Console
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Simple Task Modal (Admin-only restricted) */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center sm:p-4 z-50 backdrop-blur-xs">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold text-slate-900">Add Task</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {modalError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-rose-700 text-xs rounded-xl flex items-start space-x-2 animate-pulse">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                    <span>{modalError}</span>
                  </div>
                )}
                
                {/* 1. Customer */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer Name<span className="text-red-500 ml-0.5">*</span></label>
                  <SearchableSelect
                    options={customerOptions}
                    value={newFirm}
                    onChange={val => {
                      setNewFirm(val);
                    }}
                    placeholder="Select Customer..."
                  />
                </div>

                {/* 2. Task */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task<span className="text-red-500 ml-0.5">*</span></label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    placeholder=""
                    className="w-full px-3 py-2 text-xs border border-slate-305 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                {/* 3. Notes */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <textarea
                    value={newRemarks}
                    onChange={e => setNewRemarks(e.target.value)}
                    placeholder=""
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 h-16 resize-none"
                  />
                </div>

                {/* 4. Department */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department<span className="text-red-500 ml-0.5">*</span></label>
                  <select
                    value={newCategory}
                    required
                    onChange={e => setNewCategory(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white"
                  >
                    <option value="">-- Select Department --</option>
                    {categories.filter(c => c.isActive).map((c, idx) => (
                      <option key={`newcat-${c.id}-${idx}`} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* 5. Priority */}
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

                {/* 6. Due date */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task Due Date<span className="text-red-500 ml-0.5">*</span></label>
                  <div className="relative">
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={newDueDate}
                      onChange={e => setNewDueDate(e.target.value)}
                      className="w-full pl-3 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                </div>



                {/* 8. Photo & 9. PDF */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Attach Photo</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        id="upload-task-photo"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setTaskPhotos([reader.result as string]);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />
                      <label 
                        htmlFor="upload-task-photo"
                        className="w-full cursor-pointer flex items-center justify-center space-x-1 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors text-slate-600 text-[11px] font-bold h-[38px]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>{taskPhotos.length > 0 ? 'Photo Ready' : 'Choose Photo'}</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Show short previews of files inside modal while creating */}
                {taskPhotos.length > 0 && (
                  <div className="p-2.5 bg-slate-50 border border-slate-150 rounded-lg flex flex-wrap gap-3 text-[10.5px]">
                    {taskPhotos.map((photo, idx) => (
                      <div key={idx} className="flex items-center space-x-1 bg-white p-1 rounded border border-slate-200">
                        <img src={photo} className="h-5 w-5 object-cover rounded" alt={`Preview ${idx + 1}`} />
                        <span className="text-slate-500 font-mono">Photo {idx + 1}</span>
                        <button 
                          type="button" 
                          onClick={() => setTaskPhotos(prev => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-700 font-extrabold px-1 cursor-pointer"
                          title="Remove photo"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* 10. Assignee */}
                <div className="relative" ref={createAssigneeDropdownRef}>
                  <label className="block font-bold text-slate-700 mb-1">Assignee<span className="text-red-500 ml-0.5">*</span></label>
                  <button
                    type="button"
                    onClick={() => setCreateAssigneeDropdownOpen(!createAssigneeDropdownOpen)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800 flex justify-between items-center cursor-pointer min-h-[38px]"
                  >
                    <span className="truncate">
                      {newAssignees.length === 0 
                        ? '-- Select Assignee --' 
                        : newAssignees.join(', ')
                      }
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
                  </button>
                  {createAssigneeDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-50 p-2 space-y-1">
                      {activeEmployees.map(u => {
                        const isChecked = newAssignees.includes(u.name);
                        return (
                          <label key={u.id} className="flex items-center space-x-2 px-2.5 py-1.5 hover:bg-slate-50 rounded-lg cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleAssignee(u.name)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer shrink-0"
                            />
                            <span className="font-semibold text-slate-800 text-xs truncate">{u.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 11. Owner */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner<span className="text-red-500 ml-0.5">*</span></label>
                  <select
                    required
                    value={newOwner}
                    onChange={e => setNewOwner(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white"
                  >
                    <option value="">-- Select Owner --</option>
                    {users.map(u => (
                      <option key={u.id} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 px-4 py-3 border-t flex justify-end space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer text-xs font-bold transition-all min-h-[38px] shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="confirm-submit-btn"
                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all cursor-pointer text-xs shadow-xs min-h-[38px]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Simple Task Modal with real Photos & PDF document uploads */}
      {showUpdateModal && selectedTask && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center sm:p-4 z-50 backdrop-blur-xs">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{formatTaskTitle(selectedTask.title)}</h3>
              </div>
              <button type="button" onClick={() => setShowUpdateModal(false)} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateSubmit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {modalError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-rose-700 text-xs rounded-xl flex items-start space-x-2 animate-pulse">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                    <span>{modalError}</span>
                  </div>
                )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Update Status<span className="text-red-500 ml-0.5">*</span></label>
                <select
                  value={updateStatus}
                  onChange={e => setUpdateStatus(e.target.value)}
                  className="w-full"
                  required
                >
                  <option value="" disabled>Select Status...</option>
                  {statuses.map(s => s.name).filter(name => name.toLowerCase() === 'in progress' || name.toLowerCase() === 'completed').map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Update Remarks<span className="text-red-500 ml-0.5">*</span></label>
                <textarea
                  required
                  value={updateRemarks}
                  onChange={e => setUpdateRemarks(e.target.value)}
                  placeholder=""
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 h-24 resize-none"
                />
              </div>

              {updateStatus !== 'Completed' && (
                <div className="animate-fadeIn">
                  <label className="block font-bold text-slate-700 mb-1">
                    Next Action Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      min={tomorrowStr}
                      value={updateNextActionDate}
                      onChange={e => setUpdateNextActionDate(e.target.value)}
                      className="w-full pl-3 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium font-mono"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Time (Minutes)</label>
                <input
                  type="number"
                  min="0"
                  value={updateMinutes}
                  onChange={e => setUpdateMinutes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 border-t pt-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">UPDATE PHOTO</label>
                  <input
                    type="file"
                    accept="image/*"
                    id="upload-update-photo"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          const base64 = reader.result as string;
                          setUpdatePhotos([base64]);
                          setUpdatePhoto(base64);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                  <label 
                    htmlFor="upload-update-photo"
                    className="w-full cursor-pointer flex items-center justify-center space-x-1.5 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors text-slate-600 text-[10.5px] font-bold"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{updatePhotos.length > 0 ? 'Photo Ready' : 'Upload Image'}</span>
                  </label>
                </div>
              </div>

              {updatePhotos.length > 0 && (
                <div className="p-2.5 bg-slate-50 border border-slate-150 rounded-lg flex flex-wrap gap-2 text-[10.5px] leading-none">
                  {updatePhotos.map((photo, pidx) => (
                    <div key={pidx} className="flex items-center space-x-1 bg-white p-1 rounded border border-slate-200" id={`upload-photo-preview-${pidx}`}>
                      <img src={photo} className="h-5 w-5 object-cover rounded" alt="Upload preview" />
                      <span className="text-slate-500 font-mono text-[9px]">Photo {pidx + 1}</span>
                    </div>
                  ))}
                </div>
              )}
              </div>

              <div className="bg-slate-50 px-4 py-3 border-t flex justify-end space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="px-3.5 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer min-h-[38px] font-bold transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="confirm-update-btn"
                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all cursor-pointer min-h-[38px]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Simple Task Modal */}
      {showEditModal && editingTask && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center sm:p-4 z-50 backdrop-blur-xs">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[95vh] sm:max-w-2xl sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Edit Task Details</h3>
                <span className="text-[10px] text-amber-600 font-bold uppercase">Task Management Console</span>
              </div>
              <button type="button" onClick={() => { setShowEditModal(false); setEditingTask(null); }} className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors" title="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {modalError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-rose-700 text-xs rounded-xl flex items-start space-x-2 animate-pulse">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                    <span>{modalError}</span>
                  </div>
                )}
                
                {/* 1. Customer */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer Name<span className="text-red-500 ml-0.5">*</span></label>
                  <SearchableSelect
                    options={customerOptions}
                    value={editFirm}
                    onChange={val => {
                      setEditFirm(val);
                    }}
                    placeholder="Select Customer..."
                  />
                </div>

                {/* 2. Task */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task Name<span className="text-red-500 ml-0.5">*</span></label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-305 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold"
                  />
                </div>

                {/* 3. Notes */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <textarea
                    value={editRemarks}
                    onChange={e => setEditRemarks(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 h-16 resize-none"
                  />
                </div>

                {/* 4. Category */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">category<span className="text-red-500 ml-0.5">*</span></label>
                  <select
                    value={editCategory}
                    required
                    onChange={e => setEditCategory(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white"
                  >
                    <option value="">-- Select Category --</option>
                    {categories.filter(c => c.isActive).map((c, idx) => (
                      <option key={`editcat-${c.id}-${idx}`} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* 5. Priority Level */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority Level</label>
                  <div className="flex h-[38px] space-x-1">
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

                {/* 6. Due date */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task Due Date<span className="text-red-500 ml-0.5">*</span></label>
                  <div className="relative">
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={editDueDate}
                      onChange={e => setEditDueDate(e.target.value)}
                      className="w-full pl-3 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                </div>



                {/* 8. Photo & 9. PDF */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Change Photo</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        id="edit-task-photo"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setEditPhotos([reader.result as string]);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />
                      <label 
                        htmlFor="edit-task-photo"
                        className="w-full cursor-pointer flex items-center justify-center space-x-1 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors text-slate-600 text-[11px] font-bold h-[38px]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>{editPhotos.length > 0 ? 'Photo Selected' : 'Replace Photo'}</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Show short previews of files inside modal while editing */}
                {editPhotos.length > 0 && (
                  <div className="p-2.5 bg-slate-50 border border-slate-150 rounded-lg flex flex-wrap gap-3 text-[10.5px]">
                    {editPhotos.map((photo, idx) => (
                      <div key={idx} className="flex items-center space-x-1 bg-white p-1 rounded border border-slate-200">
                        {photo.startsWith('data:') ? (
                          <img src={photo} className="h-5 w-5 object-cover rounded" alt={`Preview ${idx + 1}`} />
                        ) : (
                          <span className="text-emerald-600 font-mono">Original Photo</span>
                        )}
                        <span className="text-slate-550 font-mono">Photo {idx + 1}</span>
                        <button 
                          type="button" 
                          onClick={() => setEditPhotos(prev => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700 font-extrabold px-1 cursor-pointer"
                          title="Remove photo"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* 10. Assignee */}
                <div className="relative" ref={editAssigneeDropdownRef}>
                  <label className="block font-bold text-slate-700 mb-1">Assignee<span className="text-red-500 ml-0.5">*</span></label>
                  <button
                    type="button"
                    onClick={() => setEditAssigneeDropdownOpen(!editAssigneeDropdownOpen)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800 flex justify-between items-center cursor-pointer min-h-[38px]"
                  >
                    <span className="truncate">
                      {editAssignees.length === 0 
                        ? '-- Select Assignee --' 
                        : editAssignees.join(', ')
                      }
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
                  </button>
                  {editAssigneeDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-50 p-2 space-y-1">
                      {activeEmployees.map(u => {
                        const isChecked = editAssignees.includes(u.name);
                        return (
                          <label key={u.id} className="flex items-center space-x-2 px-2.5 py-1.5 hover:bg-slate-50 rounded-lg cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleEditAssignee(u.name)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer shrink-0"
                            />
                            <span className="font-semibold text-slate-800 text-xs truncate">{u.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 11. Owner */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner<span className="text-red-500 ml-0.5">*</span></label>
                  <select
                    required
                    value={editOwner}
                    onChange={e => setEditOwner(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-305 rounded-lg bg-white"
                  >
                    <option value="">-- Select Owner --</option>
                    {users.map(u => (
                      <option key={u.id} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 px-4 py-3 border-t flex justify-end space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setEditingTask(null); }}
                  className="px-4 py-2 border border-red-600 bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer text-xs font-bold transition-all min-h-[38px] shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all cursor-pointer text-xs shadow-xs min-h-[38px]"
                >
                  Submit Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action History Logs Modal */}
      {showHistoryModal && historyTaskId && (() => {
        const taskObj = tasks.find(t => t.id === historyTaskId);
        const taskLogs = logs.filter(l => {
          if (l.taskId !== historyTaskId) return false;
          if (!l.remarks) return false;
          const cleanRemarks = l.remarks.trim().toLowerCase();
          const cleanStatus = (l.status || '').trim().toLowerCase();
          if (
            cleanRemarks === 'task created.' ||
            cleanRemarks === 'task created and assigned.' ||
            cleanRemarks === 'task initialized and assigned.' ||
            cleanRemarks === 'task assigned to employees.' ||
            cleanRemarks.includes('bulk uploaded') ||
            cleanRemarks.includes('initialization') ||
            cleanRemarks === 'created' ||
            cleanRemarks.includes('task edited') ||
            cleanStatus === 'create' ||
            cleanStatus === 'created' ||
            cleanStatus === 'edit' ||
            cleanStatus === 'edited'
          ) {
            return false;
          }
          return true;
        });
        return (
          <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center sm:p-4 z-50 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-4xl sm:rounded-xl overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-scale-up">
              <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Task Performance Action History</h3>
                  {taskObj && (
                    <span className="text-[10px] text-indigo-600 font-extrabold uppercase">{formatTaskTitle(taskObj.title)}</span>
                  )}
                </div>
                <button 
                  type="button"
                  onClick={() => {
                    setShowHistoryModal(false);
                    setHistoryTaskId(null);
                  }} 
                  className="text-rose-700 hover:text-rose-900 hover:bg-rose-100/80 cursor-pointer p-1 rounded-lg transition-colors"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 text-xs">
                {taskLogs.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 italic font-medium">
                    No update logs are currently recorded for this task.
                  </div>
                ) : (() => {
                  const sortedLogs = [...taskLogs].sort(
                    (a, b) => new Date(b.updateDate).getTime() - new Date(a.updateDate).getTime()
                  );
                  return (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-3xs">
                      <table className="table-auto min-w-[750px] w-full border-collapse text-xs text-left">
                        <thead className="bg-[#1e293b] text-slate-100 font-bold uppercase text-[9.5px] select-none sticky top-0">
                          <tr>
                            <th className="px-4 py-3 text-center w-14 border border-slate-700">Sl. No.</th>
                            <th className="px-4 py-3 border border-slate-700 w-36">Timestamp</th>
                            <th className="px-4 py-3 border border-slate-700 w-36">Operator</th>
                            <th className="px-4 py-3 text-center border border-slate-700 w-24">Status</th>
                            <th className="px-4 py-3 border border-slate-700 w-32">Next Action Date</th>
                            <th className="px-4 py-3 border border-slate-700">Remarks / Message</th>
                            <th className="px-4 py-3 text-center border border-slate-700 w-24">Photo</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white font-medium text-slate-600">
                          {sortedLogs.map((log, index) => {
                            const isCompleted = log.status === 'Completed';
                            return (
                              <tr key={log.id || index} className="hover:bg-slate-50 transition-colors">
                                <td className="px-4 py-3.5 text-center border border-slate-200 font-bold bg-slate-50/50 text-slate-500 w-14">
                                  {index + 1}
                                </td>
                                <td className="px-4 py-3.5 border border-slate-200 font-mono text-[10.5px] whitespace-nowrap text-slate-500">
                                  {formatDate(log.updateDate)}
                                </td>
                                <td className="px-4 py-3.5 border border-slate-200 font-bold text-slate-850">
                                  {log.updatedBy}
                                </td>
                                <td className="px-4 py-3.5 border border-slate-200 text-center">
                                  <span className={`inline-block text-[9.5px] font-bold uppercase py-0.5 px-2 rounded-full border ${
                                    isCompleted 
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  }`}>
                                    {log.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 border border-slate-200 font-mono text-[10.5px] text-indigo-900 font-bold whitespace-nowrap animate-fadeIn">
                                  {log.nextActionDate ? formatDate(log.nextActionDate) : <span className="text-slate-400 italic font-normal">-</span>}
                                </td>
                                <td className="px-4 py-3.5 border border-slate-200 whitespace-normal break-words leading-relaxed max-w-[300px]">
                                  <div>
                                    {getDisplayRemarks(log.remarks) || <span className="text-slate-400 italic">No notes definition.</span>}
                                  </div>
                                  {log.minutes && (
                                    <div className="mt-1">
                                      <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-700 border border-amber-200 font-bold px-1.5 py-0.5 rounded">
                                        ⏱️ {log.minutes} mins
                                      </span>
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-center border border-slate-200 w-24">
                                  {log.updateMultiplePhotos && log.updateMultiplePhotos.length > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => setViewingPhotoUrl(log.updateMultiplePhotos!.join('|'))}
                                      className="relative h-7 w-7 hover:scale-105 transition-transform cursor-pointer border border-slate-200 rounded overflow-visible inline-block bg-white"
                                      title="View attached photos"
                                    >
                                      <img 
                                        src={log.updateMultiplePhotos[0]} 
                                        className="h-full w-full object-cover" 
                                        alt="Doc Attachment" 
                                        referrerPolicy="no-referrer"
                                      />
                                      {log.updateMultiplePhotos.length > 1 && (
                                        <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[8px] font-extrabold h-4 px-1 rounded-full flex items-center justify-center min-w-4 border border-white z-10 shadow-xs">
                                          +{log.updateMultiplePhotos.length - 1}
                                        </span>
                                      )}
                                    </button>
                                  ) : log.updatePhotoUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => setViewingPhotoUrl(log.updatePhotoUrl!)}
                                      className="h-7 w-7 hover:scale-105 transition-transform cursor-pointer border border-slate-200 rounded overflow-hidden inline-block"
                                      title="View attached photo"
                                    >
                                      <img 
                                        src={log.updatePhotoUrl} 
                                        className="h-full w-full object-cover" 
                                        alt="Doc Attachment" 
                                        referrerPolicy="no-referrer"
                                      />
                                    </button>
                                  ) : (
                                    <span className="text-slate-400 font-mono text-[10px]">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              <div className="bg-slate-50 px-5 py-3 border-t text-right shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowHistoryModal(false);
                    setHistoryTaskId(null);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer"
                >
                  Close Viewer
                </button>
              </div>
            </div>
          </div>
          );
      })()}

      {/* Two Column Table Details Modal */}
      {showGridDetailsModal && gridDetailsTask && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white w-full max-h-[90vh] max-w-2xl rounded-xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col animate-scale-up">
            {/* Header */}
            <div className="bg-[#1e293b] text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold tracking-tight">Task Information Details</h3>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowGridDetailsModal(false);
                  setGridDetailsTask(null);
                }} 
                className="p-1 rounded-lg text-rose-500 hover:text-rose-300 hover:bg-slate-800 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
              <div className="overflow-hidden rounded-lg border border-slate-200 shadow-3xs">
                <table className="w-full border-collapse text-left text-xs">
                  <tbody>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Task</td>
                      <td className="font-extrabold text-slate-900 px-3 py-2 border border-slate-200 leading-normal">{formatTaskTitle(gridDetailsTask.title)}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Customer</td>
                      <td className="font-extrabold text-slate-900 px-3 py-2 border border-slate-200 leading-normal">{gridDetailsTask.firm}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Category</td>
                      <td className="font-bold text-slate-900 px-3 py-2 border border-slate-200">{gridDetailsTask.category}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Priority</td>
                      <td className="font-bold text-slate-900 px-3 py-2 border border-slate-200">{gridDetailsTask.priority}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Due Date</td>
                      <td className="font-mono font-extrabold text-slate-900 px-3 py-2 border border-slate-200">{formatDate(gridDetailsTask.dueDate)}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Assigned Employees</td>
                      <td className="font-bold text-slate-900 px-3 py-2 border border-slate-200">
                        {gridDetailsTask.assignees && gridDetailsTask.assignees.length > 0 ? (
                          gridDetailsTask.assignees.join(', ')
                        ) : (
                          <span className="text-slate-800 italic">No employees assigned</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Owner</td>
                      <td className="font-bold text-slate-900 px-3 py-2 border border-slate-200">{gridDetailsTask.owner}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Date</td>
                      <td className="font-mono font-bold text-slate-900 px-3 py-2 border border-slate-200">
                        {formatDate(gridDetailsTask.date)}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Notes</td>
                      <td className="text-slate-900 leading-relaxed whitespace-pre-wrap font-sans px-3 py-2 border border-slate-200">
                        {gridDetailsTask.remarks || <span className="text-slate-800 italic font-normal">No description instructions provided.</span>}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Last Updated</td>
                      <td className="font-mono text-slate-900 px-3 py-2 border border-slate-200 font-bold">
                        {gridDetailsTask.lastUpdateDate ? formatDate(gridDetailsTask.lastUpdateDate) : <span className="text-slate-800 italic font-normal">Never updated</span>}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-100/90 font-black text-slate-900 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Last Update Remarks</td>
                      <td className="text-slate-900 leading-relaxed italic px-3 py-2 border border-slate-200 font-medium">
                        {getDisplayRemarks(gridDetailsTask.lastUpdateRemarks) || <span className="text-slate-800 italic font-normal">No update remarks logged</span>}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-[#f0f2fe] font-black text-indigo-950 text-left px-3 py-2 border border-slate-200 uppercase tracking-wider text-[10px] select-none whitespace-nowrap w-28 shrink-0">Next Action Date</td>
                      <td className="font-mono font-bold text-indigo-950 px-3 py-2 border border-slate-200">
                        {gridDetailsTask.nextActionDate ? formatDate(gridDetailsTask.nextActionDate) : <span className="text-slate-800 italic font-normal">-</span>}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Photos/Attachments inside details if present */}
              {(gridDetailsTask.photoUrl || (gridDetailsTask.multiplePhotos && gridDetailsTask.multiplePhotos.length > 0)) && (
                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider select-none">Attached Photos</p>
                    <div className="flex flex-wrap gap-2">
                      {gridDetailsTask.multiplePhotos && gridDetailsTask.multiplePhotos.length > 0 ? (
                        gridDetailsTask.multiplePhotos.map((photo, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => setViewingPhotoUrl(photo)}
                            className="h-12 w-12 rounded overflow-hidden border border-slate-300 hover:scale-105 transition-transform bg-white p-0.5 cursor-pointer"
                          >
                            <img src={photo} alt={`Attachment ${pIdx}`} className="h-full w-full object-cover rounded" referrerPolicy="no-referrer" />
                          </button>
                        ))
                      ) : gridDetailsTask.photoUrl ? (
                        <button
                          type="button"
                          onClick={() => setViewingPhotoUrl(gridDetailsTask.photoUrl!)}
                          className="h-12 w-12 rounded overflow-hidden border border-slate-300 hover:scale-105 transition-transform bg-white p-0.5 cursor-pointer"
                        >
                          <img src={gridDetailsTask.photoUrl} alt="Attachment" className="h-full w-full object-cover rounded" referrerPolicy="no-referrer" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-5 py-3 border-t flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowGridDetailsModal(false);
                  setGridDetailsTask(null);
                }}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer shadow-3xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTaskId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 text-slate-800 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-2.5 bg-rose-50 rounded-full border border-rose-100">
                <Trash2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Delete Task</h3>
                <p className="text-[11px] text-slate-500 font-semibold">Permanent System Removal</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Are you sure you want to permanently delete this task from the system? All associated history logs will also be removed. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingTaskId(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deletingTaskId) {
                    onDeleteTask(deletingTaskId);
                    setDeletingTaskId(null);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Yes, Delete Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [20, 30, 50, 100, 150]
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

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

  return (
    <div className="flex justify-center items-center px-4 py-3 bg-slate-50 border-t border-slate-200 rounded-b-xl text-xs">
      <div className="flex items-center space-x-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
          disabled={currentPage <= 1}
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
              onClick={() => onPageChange(p as number)}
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
          onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage >= totalPages}
          className="px-2.5 py-1.5 border border-slate-300 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-r-md disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-3xs cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
