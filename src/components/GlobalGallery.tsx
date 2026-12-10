import React, { useState, useMemo } from 'react';
import { 
  Search, Calendar, User, 
  Image as ImageIcon, Grid, List, 
  Download, Trash2, X, ChevronRight,
  Tag, Briefcase, Plus, Loader2,
  CheckSquare, Square, AlertTriangle, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '../lib/utils';
import { GalleryItem, Role, Elderly, User as UserType } from '../types';
import { ROLE_LABELS } from '../constants';
import { PhotoUpload } from './PhotoUpload';

interface GlobalGalleryProps {
  items: GalleryItem[];
  onDelete?: (id: string) => Promise<void> | void;
  onDeleteMultiple?: (ids: string[]) => Promise<void> | void;
  onDownload?: (item: GalleryItem) => void;
  onSavePhotos?: (photos: string[], patientId: string, patientName: string, activityType: string, description?: string, category?: GalleryItem['category']) => Promise<void>;
  patients?: Elderly[];
  user?: UserType;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
}

const safeFormatDate = (dateStr: string | undefined, pattern: string, fallback = '') => {
  if (!dateStr) return fallback;
  try {
    const parsed = parseISO(dateStr);
    if (Number.isNaN(parsed.getTime())) return fallback;
    return format(parsed, pattern, { locale: ptBR });
  } catch {
    return fallback;
  }
};

export const GlobalGallery: React.FC<GlobalGalleryProps> = ({ 
  items, 
  onDelete, 
  onDeleteMultiple,
  onDownload,
  onSavePhotos,
  patients = [],
  user,
  showToast
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role | 'ALL'>('ALL');
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedCategory, setSelectedCategory] = useState<GalleryItem['category'] | 'ALL'>('ALL');
  
  // Multi-select & delete confirmation states
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Add Photo Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPhotos, setNewPhotos] = useState<string[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [activityType, setActivityType] = useState('');
  const [description, setDescription] = useState('');
  const [newCategory, setNewCategory] = useState<GalleryItem['category']>('MULTIDISCIPLINAR');
  const [isSaving, setIsSaving] = useState(false);

  const canDelete = Boolean(onDelete || onDeleteMultiple);

  const filteredItems = useMemo(() => {
    return (items || []).filter(item => {
      const matchesSearch = 
      (item.patientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.professionalName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.activityType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((item.description || '').toLowerCase().includes(searchTerm.toLowerCase()) || false);
      
      const matchesRole = selectedRole === 'ALL' || item.professionalRole === selectedRole;
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      
      return matchesSearch && matchesRole && matchesCategory;
    }).sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  }, [items, searchTerm, selectedRole, selectedCategory]);

  const groupedItems = useMemo(() => {
    const groups: { [key: string]: GalleryItem[] } = {};
    filteredItems.forEach(item => {
      const date = (item.date || '').split('T')[0] || 'sem-data';
      if (!groups[date]) groups[date] = [];
      groups[date].push(item);
    });
    return groups;
  }, [filteredItems]);

  const allFilteredSelected = filteredItems.length > 0 && filteredItems.every(i => selectedIds.includes(i.id));

  const toggleSelectId = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map(i => i.id));
    }
  };

  const handleToggleSelectionMode = () => {
    setIsSelectionMode(prev => {
      if (prev) setSelectedIds([]);
      return !prev;
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteIds || confirmDeleteIds.length === 0) return;
    setIsDeleting(true);
    try {
      if (confirmDeleteIds.length === 1 && onDelete) {
        await onDelete(confirmDeleteIds[0]);
      } else if (onDeleteMultiple) {
        await onDeleteMultiple(confirmDeleteIds);
      } else if (onDelete) {
        for (const id of confirmDeleteIds) {
          await onDelete(id);
        }
      }

      if (selectedItem && confirmDeleteIds.includes(selectedItem.id)) {
        setSelectedItem(null);
      }
      setSelectedIds(prev => prev.filter(id => !confirmDeleteIds.includes(id)));
      if (isSelectionMode && confirmDeleteIds.length >= selectedIds.length) {
        setIsSelectionMode(false);
        setSelectedIds([]);
      }
      setConfirmDeleteIds(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadItem = (item: GalleryItem) => {
    if (onDownload) {
      onDownload(item);
      return;
    }
    try {
      const link = document.createElement('a');
      link.href = item.url;
      link.download = `foto-galeria-${item.id}.jpg`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      showToast?.('Não foi possível baixar a imagem.', 'error');
    }
  };

  const handleSaveNewPhotos = async () => {
    if (!onSavePhotos || !showToast || !user) return;
    
    const isInstitutional = newCategory !== 'MULTIDISCIPLINAR';
    
    if (newPhotos.length === 0 || (!selectedPatientId && !isInstitutional) || !activityType) {
      showToast('Preencha todos os campos obrigatórios e adicione ao menos uma foto.', 'error');
      return;
    }

    const patient = (patients || []).find(p => p.id === selectedPatientId);
    const patientName = patient?.name || '';

    setIsSaving(true);
    try {
      await onSavePhotos(newPhotos, selectedPatientId, patientName, activityType, description, newCategory);
      showToast('Fotos adicionadas com sucesso!', 'success');
      setIsAddModalOpen(false);
      setNewPhotos([]);
      setSelectedPatientId('');
      setActivityType('');
      setDescription('');
      setNewCategory('MULTIDISCIPLINAR');
    } catch {
      showToast('Erro ao salvar fotos.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const itemsPendingDeletion = useMemo(() => {
    if (!confirmDeleteIds) return [];
    return (items || []).filter(i => confirmDeleteIds.includes(i.id));
  }, [confirmDeleteIds, items]);

  return (
    <div className="space-y-8">
      {/* Header & Filters */}
      <div className="flex flex-col gap-6 bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex-1 w-full">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text"
                placeholder="Buscar por idoso, profissional ou atividade..."
                className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-green-500 text-gray-800 dark:text-white transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {canDelete && filteredItems.length > 0 && (
              <button
                type="button"
                onClick={handleToggleSelectionMode}
                className={cn(
                  "flex items-center justify-center gap-2 px-5 py-4 font-bold rounded-2xl transition-all whitespace-nowrap border",
                  isSelectionMode
                    ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800"
                    : "bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                )}
              >
                {isSelectionMode ? <X size={18} /> : <CheckSquare size={18} />}
                {isSelectionMode ? 'Cancelar Seleção' : 'Apagar Fotos'}
              </button>
            )}

            <button 
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center justify-center gap-2 px-6 py-4 bg-green-600 text-white font-bold rounded-2xl hover:bg-green-700 transition-all shadow-lg shadow-green-200 dark:shadow-none whitespace-nowrap"
            >
              <Plus size={20} />
              Adicionar Fotos
            </button>

            <div className="flex bg-gray-50 dark:bg-gray-800 p-1 rounded-2xl">
              <button 
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  "p-3 rounded-xl transition-all",
                  viewMode === 'grid' ? "bg-white dark:bg-gray-700 text-green-600 shadow-sm" : "text-gray-400"
                )}
                title="Visualização em grade"
              >
                <Grid size={20} />
              </button>
              <button 
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  "p-3 rounded-xl transition-all",
                  viewMode === 'list' ? "bg-white dark:bg-gray-700 text-green-600 shadow-sm" : "text-gray-400"
                )}
                title="Visualização em lista"
              >
                <List size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Multi-select Bulk Delete Action Bar */}
        <AnimatePresence>
          {isSelectionMode && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60"
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-gray-900 border border-red-200 dark:border-red-800 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-red-100/60 transition-colors"
                >
                  {allFilteredSelected ? <CheckSquare size={15} className="text-red-600" /> : <Square size={15} className="text-gray-400" />}
                  {allFilteredSelected ? 'Desmarcar Todas' : `Selecionar Todas (${filteredItems.length})`}
                </button>
                <span className="text-xs font-bold text-red-700 dark:text-red-300">
                  {selectedIds.length === 0
                    ? 'Clique nas fotos abaixo para selecionar'
                    : `${selectedIds.length} ${selectedIds.length === 1 ? 'foto selecionada' : 'fotos selecionadas'}`}
                </span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setConfirmDeleteIds([...selectedIds])}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Trash2 size={15} />
                  Apagar Selecionadas ({selectedIds.length})
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap gap-2">
          <button 
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all",
              selectedCategory === 'ALL' 
                ? "bg-green-600 text-white shadow-md shadow-green-100" 
                : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
            )}
          >
            Todos os Tipos
          </button>
          <button 
            type="button"
            onClick={() => setSelectedCategory('MULTIDISCIPLINAR')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all",
              selectedCategory === 'MULTIDISCIPLINAR' 
                ? "bg-green-600 text-white shadow-md shadow-green-100" 
                : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
            )}
          >
            Multidisciplinar
          </button>
          <button 
            type="button"
            onClick={() => setSelectedCategory('OFICINA')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all",
              selectedCategory === 'OFICINA' 
                ? "bg-green-600 text-white shadow-md shadow-green-100" 
                : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
            )}
          >
            Oficinas
          </button>
          <button 
            type="button"
            onClick={() => setSelectedCategory('REUNIAO')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all",
              selectedCategory === 'REUNIAO' 
                ? "bg-green-600 text-white shadow-md shadow-green-100" 
                : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
            )}
          >
            Reuniões
          </button>
          <button 
            type="button"
            onClick={() => setSelectedCategory('OUTROS')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all",
              selectedCategory === 'OUTROS' 
                ? "bg-green-600 text-white shadow-md shadow-green-100" 
                : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
            )}
          >
            Outros
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button 
            type="button"
            onClick={() => setSelectedRole('ALL')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all",
              selectedRole === 'ALL' 
                ? "bg-green-600 text-white shadow-md shadow-green-100" 
                : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
            )}
          >
            Todas as Áreas
          </button>
          {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
            <button 
              type="button"
              key={role}
              onClick={() => setSelectedRole(role)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                selectedRole === role 
                  ? "bg-green-600 text-white shadow-md shadow-green-100" 
                  : "bg-gray-50 dark:bg-gray-800 text-gray-500 hover:bg-gray-100"
              )}
            >
              {ROLE_LABELS[role]}
            </button>
          ))}
        </div>
      </div>

      {/* Gallery Content */}
      <div className="space-y-12">
        {(Object.entries(groupedItems) as [string, GalleryItem[]][]).map(([date, dayItems]) => (
          <div key={date} className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-gray-100 dark:bg-gray-800" />
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <Calendar size={14} />
                {date === 'sem-data' ? 'Sem data' : safeFormatDate(date, "dd 'de' MMMM 'de' yyyy", date)}
              </h3>
              <div className="h-px flex-1 bg-gray-100 dark:bg-gray-800" />
            </div>

            {viewMode === 'grid' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {dayItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <motion.div
                      layoutId={item.id}
                      key={item.id}
                      onClick={() => isSelectionMode ? toggleSelectId(item.id) : setSelectedItem(item)}
                      className={cn(
                        "group flex flex-col bg-white dark:bg-gray-900 rounded-[32px] overflow-hidden cursor-pointer shadow-sm hover:shadow-xl transition-all border",
                        isSelected
                          ? "border-red-500 ring-2 ring-red-500/40 shadow-md"
                          : "border-gray-100 dark:border-gray-800"
                      )}
                    >
                      <div className="relative aspect-square overflow-hidden">
                        <img 
                          src={item.url} 
                          alt={item.activityType} 
                          className={cn(
                            "w-full h-full object-cover transition-transform duration-500 group-hover:scale-110",
                            isSelected && "brightness-90"
                          )}
                          referrerPolicy="no-referrer"
                        />

                        {/* Selection Checkbox OR Direct Delete Button */}
                        {isSelectionMode ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelectId(item.id);
                            }}
                            aria-label={isSelected ? 'Desmarcar foto' : 'Selecionar foto'}
                            className={cn(
                              "absolute top-3 left-3 w-8 h-8 rounded-xl flex items-center justify-center transition-all shadow-md border-2",
                              isSelected
                                ? "bg-red-600 border-white text-white"
                                : "bg-white/90 dark:bg-gray-900/90 border-gray-300 dark:border-gray-600 text-transparent hover:border-red-500"
                            )}
                          >
                            <Check size={16} strokeWidth={3} />
                          </button>
                        ) : canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteIds([item.id]);
                            }}
                            title="Apagar foto"
                            aria-label="Apagar foto"
                            className="absolute top-3 left-3 p-2 bg-red-600/90 hover:bg-red-600 text-white rounded-xl shadow-md backdrop-blur-sm transition-all opacity-95 sm:opacity-80 sm:group-hover:opacity-100 hover:scale-105 active:scale-95"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}

                        <div className="absolute top-3 right-3 px-2 py-1 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-lg text-[8px] font-bold text-green-600 uppercase shadow-sm">
                          {item.category !== 'MULTIDISCIPLINAR' ? item.category : ROLE_LABELS[item.professionalRole]}
                        </div>
                      </div>
                      
                      <div className="p-4 space-y-1.5 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] font-black text-green-600 uppercase truncate">
                            {item.category === 'MULTIDISCIPLINAR' ? item.patientName : item.category}
                          </p>
                          <span className="text-[8px] text-gray-400 font-bold whitespace-nowrap">
                            {safeFormatDate(item.date, 'HH:mm')}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-gray-800 dark:text-white truncate">
                          {item.activityType}
                        </h4>
                        {item.description && (
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed italic">
                            "{item.description}"
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {dayItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <div 
                      key={item.id}
                      onClick={() => isSelectionMode ? toggleSelectId(item.id) : setSelectedItem(item)}
                      className={cn(
                        "flex items-center gap-4 sm:gap-6 p-4 bg-white dark:bg-gray-900 rounded-3xl border transition-all cursor-pointer group",
                        isSelected
                          ? "border-red-500 ring-2 ring-red-500/30 bg-red-50/30 dark:bg-red-950/10"
                          : "border-gray-100 dark:border-gray-800 hover:border-green-200 dark:hover:border-green-900/30"
                      )}
                    >
                      {isSelectionMode && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectId(item.id);
                          }}
                          aria-label={isSelected ? 'Desmarcar foto' : 'Selecionar foto'}
                          className={cn(
                            "w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all",
                            isSelected
                              ? "bg-red-600 border-red-600 text-white"
                              : "bg-gray-50 dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-transparent"
                          )}
                        >
                          <Check size={15} strokeWidth={3} />
                        </button>
                      )}

                      <div className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0">
                        <img src={item.url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-[10px] font-bold rounded-md uppercase">
                            {ROLE_LABELS[item.professionalRole]}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium">
                            {safeFormatDate(item.date, 'HH:mm')}
                          </span>
                        </div>
                        <h4 className="font-bold text-gray-800 dark:text-white truncate">{item.patientName || item.category}</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{item.activityType}</p>
                        {item.description && (
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 line-clamp-2 italic leading-relaxed">
                            "{item.description}"
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-gray-400 group-hover:text-green-600 transition-colors">
                        <div className="text-right hidden md:block">
                          <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{item.professionalName}</p>
                          <p className="text-[10px]">Responsável</p>
                        </div>
                        {canDelete && !isSelectionMode && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteIds([item.id]);
                            }}
                            title="Apagar foto"
                            aria-label="Apagar foto"
                            className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white transition-all active:scale-95"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                        <ChevronRight size={20} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className="py-20 text-center space-y-4">
            <div className="w-24 h-24 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto text-gray-300 dark:text-gray-700">
              <ImageIcon size={48} />
            </div>
            <div className="max-w-xs mx-auto">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Nenhuma foto encontrada</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Tente ajustar seus filtros ou adicione novos registros nas áreas multidisciplinares.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Add Photo Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-2 md:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-gray-900 w-full max-w-2xl max-h-[95vh] md:max-h-[90vh] rounded-[32px] md:rounded-[40px] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-5 md:p-8 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white dark:bg-gray-900 sticky top-0 z-20">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse" />
                    <span className="text-[10px] font-black text-green-600 uppercase tracking-widest">Galeria</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-gray-800 dark:text-white">Adicionar Fotos</h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)} 
                  className="p-2 md:p-3 bg-gray-50 dark:bg-gray-800 rounded-2xl text-gray-400 hover:text-gray-600 dark:hover:text-white transition-all hover:rotate-90"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 md:p-8 space-y-6 md:space-y-8 overflow-y-auto flex-1">
                <div className="space-y-4">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Categoria do Registro</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {(['MULTIDISCIPLINAR', 'OFICINA', 'REUNIAO', 'OUTROS'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewCategory(cat)}
                        className={cn(
                          "py-3 px-2 rounded-2xl text-[10px] font-bold transition-all border-2 active:scale-95",
                          newCategory === cat
                            ? "bg-green-50 dark:bg-green-900/20 border-green-500 text-green-600 shadow-sm"
                            : "bg-gray-50 dark:bg-gray-800 border-transparent text-gray-400 hover:bg-gray-100"
                        )}
                      >
                        {cat === 'MULTIDISCIPLINAR' ? 'Multidisciplinar' : cat === 'OFICINA' ? 'Oficina' : cat === 'REUNIAO' ? 'Reunião' : 'Outros'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {newCategory === 'MULTIDISCIPLINAR' && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Idoso Relacionado</label>
                      <select 
                        className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 text-sm font-bold border-none"
                        value={selectedPatientId}
                        onChange={(e) => setSelectedPatientId(e.target.value)}
                      >
                        <option value="">Selecione o Idoso</option>
                        {patients.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className={cn("space-y-2", newCategory !== 'MULTIDISCIPLINAR' && "md:col-span-2")}>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">
                      {newCategory === 'OFICINA' ? 'Nome da Oficina' : newCategory === 'REUNIAO' ? 'Pauta da Reunião' : 'Tipo de Atividade'}
                    </label>
                    <input 
                      type="text"
                      placeholder={newCategory === 'OFICINA' ? "Ex: Oficina de Artes" : newCategory === 'REUNIAO' ? "Ex: Reunião de Equipe" : "Ex: Passeio, Evento..."}
                      className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 text-sm font-bold border-none"
                      value={activityType}
                      onChange={(e) => setActivityType(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Descrição (Opcional)</label>
                  <textarea 
                    placeholder="Detalhes sobre o registro..."
                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 text-sm font-medium h-24 resize-none border-none"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="pt-4">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1 mb-4 block text-center">Selecione ou Arraste as Fotos</label>
                  <PhotoUpload 
                    photos={newPhotos}
                    onChange={setNewPhotos}
                    maxPhotos={10}
                  />
                </div>
              </div>

              <div className="p-5 md:p-8 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex gap-4 sticky bottom-0 z-20">
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-3 md:py-4 text-sm font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-2xl transition-all border border-transparent active:scale-95"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={handleSaveNewPhotos}
                  disabled={isSaving || newPhotos.length === 0}
                  className="flex-[2] py-3 md:py-4 bg-green-600 text-white text-sm font-bold rounded-2xl hover:bg-green-700 transition-all shadow-lg shadow-green-200 dark:shadow-none disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-95"
                >
                  {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Plus size={20} />}
                  Salvar na Galeria
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 md:p-8 bg-black/95 backdrop-blur-md" onClick={() => setSelectedItem(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl bg-white dark:bg-gray-900 rounded-[32px] md:rounded-[40px] overflow-hidden shadow-2xl flex flex-col md:flex-row h-[95vh] md:h-full md:max-h-[800px]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex-[3] bg-black relative flex items-center justify-center min-h-[40vh] md:min-h-0">
                <img 
                  src={selectedItem.url} 
                  alt={selectedItem.activityType} 
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
                <button 
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="absolute top-4 left-4 p-2 md:top-6 md:left-6 md:p-3 bg-black/50 text-white rounded-2xl hover:bg-black/70 transition-all backdrop-blur-md active:scale-95 z-30"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-[2] w-full md:w-[400px] flex flex-col bg-white dark:bg-gray-900 border-t md:border-t-0 md:border-l border-gray-100 dark:border-gray-800 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 sticky top-0 z-20">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse" />
                    <span className="text-[10px] font-black text-green-600 uppercase tracking-widest">Detalhes do Registro</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white leading-tight">
                    {selectedItem.activityType}
                  </h3>
                  <p className="text-[10px] md:text-sm text-gray-400 font-bold mt-1">
                    {safeFormatDate(selectedItem.date, "dd 'de' MMMM 'de' yyyy 'às' HH:mm")}
                  </p>
                </div>

                <div className="p-6 md:p-8 space-y-6 md:space-y-8 flex-1 overflow-y-auto custom-scrollbar">
                  <div className="space-y-4 md:space-y-6">
                    <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-[24px] border border-gray-100 dark:border-gray-700/50">
                      <div className="w-12 h-12 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                        <Tag size={24} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Categoria</p>
                        <p className="text-sm font-bold text-gray-800 dark:text-white">{selectedItem.category || 'Multidisciplinar'}</p>
                      </div>
                    </div>

                    {selectedItem.patientName && (
                      <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-[24px] border border-gray-100 dark:border-gray-700/50">
                        <div className="w-12 h-12 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                          <User size={24} />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Idoso</p>
                          <p className="text-sm font-bold text-gray-800 dark:text-white">{selectedItem.patientName}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-4 p-4 bg-blue-50 dark:bg-blue-900/30 rounded-[24px] border border-blue-100 dark:border-blue-900/30">
                      <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <Briefcase size={24} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Profissional</p>
                        <p className="text-sm font-bold text-gray-800 dark:text-white">{selectedItem.professionalName}</p>
                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{ROLE_LABELS[selectedItem.professionalRole]}</p>
                      </div>
                    </div>

                    {selectedItem.description && (
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Descrição / Observações</label>
                        <div className="p-5 bg-gray-50 dark:bg-gray-800/50 rounded-[24px] border border-gray-100 dark:border-gray-700/50">
                          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed italic">
                            "{selectedItem.description}"
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-6 md:p-8 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-4 sticky bottom-0 z-20">
                  <button 
                    type="button"
                    onClick={() => handleDownloadItem(selectedItem)}
                    className="flex items-center justify-center gap-2 py-4 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all active:scale-95"
                  >
                    <Download size={20} />
                    Baixar
                  </button>
                  {canDelete && (
                    <button 
                      type="button"
                      onClick={() => setConfirmDeleteIds([selectedItem.id])}
                      className="flex items-center justify-center gap-2 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-md active:scale-95"
                    >
                      <Trash2 size={20} />
                      Apagar Foto
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteIds && confirmDeleteIds.length > 0 && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => !isDeleting && setConfirmDeleteIds(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 space-y-5"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={24} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-gray-900 dark:text-white">
                    {confirmDeleteIds.length === 1
                      ? 'Apagar esta foto?'
                      : `Apagar ${confirmDeleteIds.length} fotos selecionadas?`}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    Esta ação remove permanentemente {confirmDeleteIds.length === 1 ? 'o registro fotográfico' : 'os registros fotográficos'} da Galeria Multidisciplinar e não pode ser desfeita.
                  </p>
                </div>
              </div>

              {itemsPendingDeletion.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {itemsPendingDeletion.slice(0, 5).map(photo => (
                    <img
                      key={photo.id}
                      src={photo.url}
                      alt={photo.activityType}
                      className="w-14 h-14 rounded-xl object-cover border border-gray-200 dark:border-gray-700 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ))}
                  {itemsPendingDeletion.length > 5 && (
                    <div className="w-14 h-14 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xs font-black text-gray-600 dark:text-gray-300 shrink-0">
                      +{itemsPendingDeletion.length - 5}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmDeleteIds(null)}
                  className="flex-1 py-3 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 py-3 px-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  {isDeleting ? 'Apagando...' : 'Confirmar Exclusão'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
