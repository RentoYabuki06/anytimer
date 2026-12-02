// プリセット種目。supabase/migrations/0001_init.sql の insert と id・名前を揃えること。
// 端末内 DB を作った直後（初回同期の前やローカルモード）でも種目を選べるように、ここにも持つ。

const id = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`

export const PRESET_EXERCISES: { id: string; name: string; bodyPart: string }[] = [
  { id: id(1), name: 'ベンチプレス', bodyPart: '胸' },
  { id: id(2), name: 'スクワット', bodyPart: '脚' },
  { id: id(3), name: 'デッドリフト', bodyPart: '背中' },
  { id: id(4), name: 'ショルダープレス', bodyPart: '肩' },
  { id: id(5), name: 'ラットプルダウン', bodyPart: '背中' },
  { id: id(6), name: '懸垂', bodyPart: '背中' },
  { id: id(7), name: 'ベントオーバーロウ', bodyPart: '背中' },
  { id: id(8), name: 'シーテッドロウ', bodyPart: '背中' },
  { id: id(9), name: 'インクラインベンチプレス', bodyPart: '胸' },
  { id: id(10), name: 'ダンベルプレス', bodyPart: '胸' },
  { id: id(11), name: 'チェストフライ', bodyPart: '胸' },
  { id: id(12), name: 'ディップス', bodyPart: '胸' },
  { id: id(13), name: 'レッグプレス', bodyPart: '脚' },
  { id: id(14), name: 'レッグエクステンション', bodyPart: '脚' },
  { id: id(15), name: 'レッグカール', bodyPart: '脚' },
  { id: id(16), name: 'ブルガリアンスクワット', bodyPart: '脚' },
  { id: id(17), name: 'サイドレイズ', bodyPart: '肩' },
  { id: id(18), name: 'アームカール', bodyPart: '腕' },
  { id: id(19), name: 'トライセプスプレスダウン', bodyPart: '腕' },
  { id: id(20), name: 'アブローラー', bodyPart: '腹' },
]

export const BODY_PARTS = ['胸', '背中', '脚', '肩', '腕', '腹', 'その他']
