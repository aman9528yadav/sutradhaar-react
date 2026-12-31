import React, { Component, useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Svg, { Circle } from 'react-native-svg';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Circle as CircleIcon,
  Clock,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  BarChart3,
  Settings,
  Sparkles,
  Timer,
  Play,
  Pause,
  Flag,
  Tag,
  FolderKanban,
  Layers,
  Repeat,
  X,
  Check,
  Download,
  Upload,
  Filter,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Copy,
} from 'lucide-react-native';

// --- Versioned Storage Keys (v14) ---
import { styles } from '../styles';
import { STORAGE_KEYS, PRIORITIES, REPEAT_OPTIONS, WEEKDAYS, KANBAN_COLUMNS, TIMELINE_HOURS, PX_PER_MIN, HOUR_HEIGHT, TIMELINE_TOTAL_HEIGHT, getInitialSettings } from '../constants';
import { getTodayISO, addDaysISO, addMonthsISO, addYearsISO, diffDaysISO, formatDateShort, parseTimeToMinutes, formatMinutesTo12h, minutesToHHMM, formatHourLabel, formatTimeSlotLabel, formatClock, getDayOfWeekISO, normalizeRepeatRule, normalizeTask, getRepeatLabel, isTaskVisibleOnDate, computeNextOccurrenceDate, parseQuickInput } from '../utils';

export function TaskCard({
  task,
  project,
  compact,
  expanded,
  dark,
  onToggleExpand,
  onToggleComplete,
  onToggleSubtask,
  onEdit,
  onDuplicate,
  onDelete,
  onClearDueDate,
  onStartFocus,
}: any) {
  const pri = PRIORITIES[task.priority] || PRIORITIES.medium;
  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s: any) => s.completed).length;
  const subPct = subtasks.length > 0 ? Math.round((doneSubtasks / subtasks.length) * 100) : 0;
  const repeatLabel = getRepeatLabel(task);
  const startDate = task.startDate || task.dueDate;
  const isMultiDay = Boolean(startDate && task.dueDate && startDate !== task.dueDate);
  const startsLater = Boolean(startDate && startDate > getTodayISO());
  const dur = Number(task.durationMin ?? task.duration) || 30;

  const surface = dark ? '#1e293b' : '#ffffff';
  const border = dark ? '#334155' : '#e2e8f0';
  const textMain = dark ? '#f1f5f9' : '#0f172a';
  const textMuted = dark ? '#94a3b8' : '#64748b';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: surface,
          borderColor: border,
          padding: compact ? 10 : 14,
          opacity: task.completed ? 0.72 : 1,
        },
      ]}
    >
      <View style={styles.rowStart}>
        <TouchableOpacity onPress={() => onToggleComplete(task.id)} style={{ marginTop: 2 }}>
          {task.completed ? (
            <CheckCircle2 size={20} color="#059669" />
          ) : (
            <CircleIcon size={20} color={pri.color} />
          )}
        </TouchableOpacity>

        <TouchableOpacity style={{ flex: 1 }} onPress={() => onToggleExpand(task.id)}>
          <View style={styles.rowBetween}>
            <Text
              numberOfLines={2}
              style={[
                styles.taskTitle,
                {
                  color: task.completed ? '#94a3b8' : textMain,
                  textDecorationLine: task.completed ? 'line-through' : 'none',
                  fontSize: compact ? 12 : 14,
                },
              ]}
            >
              {task.title}
            </Text>
            <View style={[styles.badge, { backgroundColor: pri.bg }]}>
              <Text style={[styles.badgeText, { color: pri.color }]}>{pri.label}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            {isMultiDay ? (
              <View style={styles.pillEmerald}>
                <Calendar size={11} color="#059669" />
                <Text style={styles.pillEmeraldText}>
                  Start {formatDateShort(startDate)} · Due {formatDateShort(task.dueDate)}
                  {task.dueTime ? ` • ${task.dueTime}` : ''}
                </Text>
              </View>
            ) : (
              <>
                {startsLater && (
                  <View style={styles.pillEmerald}>
                    <Play size={10} color="#059669" />
                    <Text style={styles.pillEmeraldText}>Starts {formatDateShort(startDate)}</Text>
                  </View>
                )}
                {task.dueDate ? (
                  <View style={styles.rowGap}>
                    <Calendar
                      size={11}
                      color={task.dueDate < getTodayISO() && !task.completed ? '#f43f5e' : textMuted}
                    />
                    <Text
                      style={{
                        fontSize: 10,
                        color:
                          task.dueDate < getTodayISO() && !task.completed ? '#f43f5e' : textMuted,
                        fontWeight:
                          task.dueDate < getTodayISO() && !task.completed ? '700' : '500',
                      }}
                    >
                      {formatDateShort(task.dueDate)}
                      {task.dueTime ? ` • ${task.dueTime}` : ''}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
            <View style={styles.rowGap}>
              <Clock size={11} color={textMuted} />
              <Text style={{ fontSize: 10, color: textMuted }}>{dur}m</Text>
            </View>
            {project && (
              <View
                style={[styles.pill, { backgroundColor: `${project.color || '#059669'}22` }]}
              >
                <Layers size={10} color={project.color || '#059669'} />
                <Text style={{ fontSize: 10, fontWeight: '700', color: project.color || '#059669' }}>
                  {project.name}
                </Text>
              </View>
            )}
            {repeatLabel && (
              <View style={styles.pillEmerald}>
                <Repeat size={10} color="#059669" />
                <Text style={styles.pillEmeraldText}>{repeatLabel}</Text>
              </View>
            )}
          </View>

          {subtasks.length > 0 && (
            <View style={{ marginTop: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 9, color: textMuted, fontWeight: '700' }}>
                  Subtasks {doneSubtasks}/{subtasks.length}
                </Text>
                <Text style={{ fontSize: 9, color: textMuted, fontWeight: '700' }}>{subPct}%</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}>
                <View style={[styles.progressFill, { width: `${subPct}%` }]} />
              </View>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {expanded && (
        <View style={[styles.expandedBox, { borderTopColor: border }]}>
          {!!task.notes && <Text style={{ fontSize: 12, color: textMain }}>{task.notes}</Text>}
          {!!task.waitingOn && (
            <Text style={{ fontSize: 11, color: '#f59e0b', fontWeight: '600' }}>
              Waiting on: {task.waitingOn}
            </Text>
          )}
          {task.tags?.length > 0 && (
            <View style={styles.metaRow}>
              {task.tags.map((tg: string) => (
                <View key={tg} style={[styles.pill, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}>
                  <Tag size={10} color={textMuted} />
                  <Text style={{ fontSize: 10, color: textMuted }}>{tg}</Text>
                </View>
              ))}
            </View>
          )}
          {subtasks.map((st: any) => (
            <TouchableOpacity
              key={st.id}
              style={styles.rowGap}
              onPress={() => onToggleSubtask(task.id, st.id)}
            >
              {st.completed ? (
                <CheckCircle2 size={14} color="#10b981" />
              ) : (
                <CircleIcon size={14} color={textMuted} />
              )}
              <Text
                style={{
                  fontSize: 12,
                  color: st.completed ? '#94a3b8' : textMain,
                  textDecorationLine: st.completed ? 'line-through' : 'none',
                }}
              >
                {st.title}
              </Text>
            </TouchableOpacity>
          ))}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.focusMiniBtn} onPress={() => onStartFocus(task)}>
              <Timer size={13} color="#fff" />
              <Text style={styles.focusMiniText}>Focus</Text>
            </TouchableOpacity>
            {!!task.dueDate && (
              <TouchableOpacity style={styles.clearDueBtn} onPress={() => onClearDueDate(task.id)}>
                <X size={13} color="#f59e0b" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#f59e0b' }}>Due</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}
              onPress={() => onDuplicate(task)}
            >
              <Copy size={13} color={textMain} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}
              onPress={() => onEdit(task)}
            >
              <Edit3 size={13} color={textMain} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: textMain }}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(task.id)}>
              <Trash2 size={13} color="#f43f5e" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

// --- Main Inner App ---
