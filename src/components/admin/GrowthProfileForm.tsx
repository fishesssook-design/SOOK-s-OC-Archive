import { useState, type FormEvent, type ReactNode } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { CharacterImageField } from '@/components/admin/CharacterImageField';
import { ContentBlocksField } from '@/components/admin/ContentBlocksField';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Character } from '@/lib/data';
import { validateGrowthForm, type GrowthFormRow } from '@/lib/characterForm';
import { deleteGrowthProfile, describeSaveError, saveGrowthProfile } from '@/lib/characterWrite';

interface Props {
  character: Character;
  originalAge: number | null;
  initial: GrowthFormRow;
  takenAges: number[];
  onDone: () => void;
}

type Status = { tone: 'error'; text: string } | null;

const INPUT_CLASS =
  'w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-300/60';

export function GrowthProfileForm({ character, originalAge, initial, takenAges, onDone }: Props) {
  const [values, setValues] = useState<GrowthFormRow>(initial);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const set = <K extends keyof GrowthFormRow>(key: K, value: GrowthFormRow[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const problem = validateGrowthForm(values, takenAges);
    if (problem) {
      setStatus({ tone: 'error', text: problem });
      return;
    }

    setSaving(true);
    setStatus(null);
    try {
      await saveGrowthProfile(character, originalAge, values);
      onDone();
    } catch (err) {
      console.error('[characters] growth profile save failed:', err);
      setStatus({ tone: 'error', text: describeSaveError(err) });
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (originalAge === null || deleting) return;

    setDeleting(true);
    setStatus(null);
    try {
      await deleteGrowthProfile(character, originalAge);
      onDone();
    } catch (err) {
      console.error('[characters] growth profile delete failed:', err);
      setConfirmingDelete(false);
      setStatus({ tone: 'error', text: describeSaveError(err) });
      setDeleting(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <FormSection title="기본 정보">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id="growth-name" label="이름" value={values.name} onChange={(v) => set('name', v)} />
            <TextField id="growth-english-name" label="영문 이름" value={values.englishName} onChange={(v) => set('englishName', v)} />
          </div>
          <TextField id="growth-catchphrase" label="한마디" value={values.catchphrase} onChange={(v) => set('catchphrase', v)} />
          <TextField
            id="growth-keywords"
            label="키워드"
            hint="쉼표로 구분해 입력해 주세요. 예: 미스터리, 야간, 츤데레"
            value={values.keywords}
            onChange={(v) => set('keywords', v)}
          />
        </FormSection>

        <FormSection title="인물 정보">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id="growth-gender" label="성별" value={values.gender} onChange={(v) => set('gender', v)} />
            <TextField id="growth-age" label="나이" type="number" min={1} max={999} value={values.age} onChange={(v) => set('age', v)} />
            <TextField id="growth-species" label="종족" value={values.species} onChange={(v) => set('species', v)} />
            <TextField id="growth-height" label="신장" value={values.height} onChange={(v) => set('height', v)} />
            <TextField id="growth-body-type" label="체형" value={values.bodyType} onChange={(v) => set('bodyType', v)} />
            <TextField id="growth-job" label="직업" value={values.job} onChange={(v) => set('job', v)} />
            <div className="grid gap-5 sm:col-span-2 sm:grid-cols-2">
              <TextField id="growth-community" label="활동 커뮤" value={values.community} onChange={(v) => set('community', v)} />
              <TextField
                id="growth-started"
                label="활동 시작"
                type="date"
                value={values.startedAt}
                onChange={(v) => set('startedAt', v)}
              />
            </div>
          </div>
        </FormSection>

        <FormSection title="이미지">
          <div className="grid gap-6 sm:grid-cols-2">
            <CharacterImageField label="썸네일" slot={values.thumbnail} onChange={(slot) => set('thumbnail', slot)} />
            <CharacterImageField label="전신" slot={values.fullBody} onChange={(slot) => set('fullBody', slot)} />
            <CharacterImageField label="배경" slot={values.background} onChange={(slot) => set('background', slot)} />
          </div>
        </FormSection>

        <FormSection title="설정">
          <ContentBlocksField label="성격" blocks={values.personality} onChange={(blocks) => set('personality', blocks)} />
          <ContentBlocksField label="특징" blocks={values.features} onChange={(blocks) => set('features', blocks)} />
        </FormSection>

        <FormSection title="성장 전용">
          <ContentBlocksField label="프로필" blocks={values.profile} onChange={(blocks) => set('profile', blocks)} />
          <ContentBlocksField label="성장 설정" blocks={values.settings} onChange={(blocks) => set('settings', blocks)} />
        </FormSection>

        {status && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {status.text}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {originalAge !== null ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={saving || deleting}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:border-red-500 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              이 성장 프로필 삭제
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving || deleting}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-yellow-400 px-5 text-sm font-semibold text-zinc-900 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? '저장 중...' : '저장하기'}
          </button>
        </div>
      </form>

      {confirmingDelete && (
        <ConfirmDialog
          title="성장 프로필 삭제"
          message={`${values.age || '?'}세 성장 프로필을 삭제할까요? 삭제한 내용은 되돌릴 수 없어요.`}
          confirmLabel="삭제하기"
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="flex items-center gap-2 border-b border-zinc-200 pb-2 text-sm font-bold text-zinc-900">
        <span className="h-4 w-1 rounded-full bg-yellow-400" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'number' | 'date';
  hint?: string;
  min?: number;
  max?: number;
}

function TextField({ id, label, value, onChange, type = 'text', hint, min, max }: TextFieldProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-zinc-800">
        {label}
      </label>
      <input
        id={id}
        type={type}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
      />
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
