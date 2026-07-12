import type { FlowLevel } from '../types'

export interface ChipOption {
  id: string
  label: string
  emoji: string
}

export const FLOW_OPTIONS: { value: FlowLevel; label: string; emoji: string }[] = [
  { value: 1, label: '점상 출혈', emoji: '🩸' },
  { value: 2, label: '적음', emoji: '💧' },
  { value: 3, label: '보통', emoji: '💧💧' },
  { value: 4, label: '많음', emoji: '💧💧💧' },
]

export const MOOD_OPTIONS: ChipOption[] = [
  { id: 'happy', label: '행복', emoji: '😊' },
  { id: 'calm', label: '평온', emoji: '😌' },
  { id: 'energetic', label: '활력', emoji: '⚡' },
  { id: 'sensitive', label: '예민', emoji: '😤' },
  { id: 'sad', label: '우울', emoji: '😢' },
  { id: 'anxious', label: '불안', emoji: '😟' },
  { id: 'tiredMind', label: '무기력', emoji: '🫠' },
  { id: 'moodSwing', label: '감정 기복', emoji: '🎢' },
]

export const SYMPTOM_OPTIONS: ChipOption[] = [
  { id: 'cramps', label: '복부 경련', emoji: '🌀' },
  { id: 'headache', label: '두통', emoji: '💢' },
  { id: 'backache', label: '허리 통증', emoji: '🔥' },
  { id: 'breastTender', label: '유방 압통', emoji: '💗' },
  { id: 'bloating', label: '복부 팽만', emoji: '🎈' },
  { id: 'acne', label: '여드름', emoji: '🫧' },
  { id: 'fatigue', label: '피로', emoji: '😴' },
  { id: 'nausea', label: '메스꺼움', emoji: '🤢' },
  { id: 'appetite', label: '식욕 증가', emoji: '🍽️' },
  { id: 'insomnia', label: '불면', emoji: '🌙' },
  { id: 'dizzy', label: '어지러움', emoji: '💫' },
  { id: 'constipation', label: '변비', emoji: '🪨' },
  { id: 'diarrhea', label: '설사', emoji: '🌊' },
  { id: 'hotFlash', label: '열감', emoji: '🌡️' },
]

export const DISCHARGE_OPTIONS: ChipOption[] = [
  { id: 'none', label: '없음', emoji: '⚪' },
  { id: 'sticky', label: '끈적임', emoji: '🔸' },
  { id: 'creamy', label: '크림형', emoji: '🥛' },
  { id: 'eggWhite', label: '계란 흰자형', emoji: '🥚' },
  { id: 'watery', label: '물기 많음', emoji: '💦' },
  { id: 'unusual', label: '평소와 다름', emoji: '⚠️' },
]

export const MED_OPTIONS: ChipOption[] = [
  { id: 'painkiller', label: '진통제', emoji: '💊' },
  { id: 'pill', label: '피임약', emoji: '🌸' },
  { id: 'supplement', label: '영양제', emoji: '🍀' },
  { id: 'antibiotic', label: '항생제', emoji: '🧪' },
  { id: 'otherMed', label: '기타 약', emoji: '🩹' },
]

export const SEX_OPTIONS: ChipOption[] = [
  { id: 'protected', label: '피임한 관계', emoji: '🛡️' },
  { id: 'unprotected', label: '피임 없는 관계', emoji: '❗' },
  { id: 'masturbation', label: '자위', emoji: '💜' },
  { id: 'highDrive', label: '성욕 높음', emoji: '🔥' },
  { id: 'lowDrive', label: '성욕 낮음', emoji: '❄️' },
]

export function labelOf(options: ChipOption[], id: string): string {
  return options.find((o) => o.id === id)?.label ?? id
}

export function emojiOf(options: ChipOption[], id: string): string {
  return options.find((o) => o.id === id)?.emoji ?? ''
}
