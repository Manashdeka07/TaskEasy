cat << 'INNEREOF' > replacement.txt
  // Dynamic sorting for the action logs
  const filteredActionLogs = logs.filter(l => {
    if (!l.remarks) return false;
    const cleanStatus = (l.status || '').trim().toLowerCase();
    
    if (cleanStatus !== 'in progress' && cleanStatus !== 'completed') {
      return false;
    }

    const cleanRemarks = l.remarks.trim().toLowerCase();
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
INNEREOF
sed -i -e '/\/\/ Dynamic sorting for the action logs/,/  });/c\' -e "$(cat replacement.txt | sed 's/$/\\/')" src/components/SimpleTasksTab.tsx
sed -i 's/\\$//' src/components/SimpleTasksTab.tsx
