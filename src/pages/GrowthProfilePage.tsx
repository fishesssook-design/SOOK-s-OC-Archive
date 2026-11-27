import { ArrowLeft, Pencil } from 'lucide-react';
import { CharacterHero } from '@/components/detail/CharacterHero';
import { PageTitleBar, PageTitleButton, PAGE_CONTAINER_CLASS } from '@/components/layout/PageTitleBar';
import { DetailSection } from '@/components/detail/DetailSection';
import { SILHOUETTE_SRC } from '@/components/common/CharacterImage';
import { StatusMessage } from '@/components/common/StatusMessage';
import type { Character } from '@/lib/data';
import { buildProfileRows } from '@/lib/characterProfile';
import { formatDexNumber } from '@/lib/format';
import { navigate } from '@/lib/navigation';
import { useCharacters } from '@/hooks/useCharacters';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useLocation } from '@/hooks/useLocation';

interface Props {
  id: number;
  age: number;
}

export function GrowthProfilePage({ id, age }: Props) {
  const { search } = useLocation();
  const isAdmin = useIsAdmin();
  const { characters, error } = useCharacters();
  const goToList = () => navigate(`/${search}`);
  const goToDetail = () => navigate(`/character/${id}${search}`);

  if (error) {
    return <StatusMessage message="캐릭터 정보를 불러오지 못했습니다." action={{ label: '목록으로', onClick: goToList }} />;
  }
  if (!characters) {
    return <StatusMessage message="캐릭터를 불러오는 중입니다." />;
  }

  const character = characters.find((item) => item.id === id);
  if (!character || (!character.is_public && !isAdmin)) {
    return <StatusMessage message="해당 캐릭터를 찾을 수 없습니다." action={{ label: '목록으로', onClick: goToList }} />;
  }

  const profile = character.growth_profiles.find((item) => item.age === age);
  if (!profile) {
    return <StatusMessage message="해당 나이의 프로필을 찾을 수 없습니다." action={{ label: '캐릭터 상세로', onClick: goToDetail }} />;
  }

  const fullBodySrc = (profile.full_body_url ? character.image_srcs[profile.full_body_url] : undefined) ?? SILHOUETTE_SRC;
  const profileCharacter: Character = {
    ...character,
    name: profile.name || character.name,
    english_name: profile.english_name || character.english_name,
    catchphrase: profile.catchphrase || character.catchphrase,
    community: profile.community || character.community,
    started_at: profile.started_at || character.started_at,
  };

  return (
    <main className={PAGE_CONTAINER_CLASS}>
      <PageTitleBar
        title="성장 프로필"
        meta={<span className="text-xs font-semibold text-zinc-400">No. {formatDexNumber(character.dex_number)}</span>}
      >
        {isAdmin && (
          <PageTitleButton onClick={() => navigate(`/admin/characters/${character.id}/growth/${age}`)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            수정
          </PageTitleButton>
        )}
        <PageTitleButton onClick={goToDetail}>
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          캐릭터 상세로
        </PageTitleButton>
      </PageTitleBar>

      <div className="mt-[72px]">
        <CharacterHero
          character={profileCharacter}
          profileRows={buildProfileRows(profileCharacter, `${age}세`, profile)}
          fullBodySrc={fullBodySrc}
          activeAge={age}
          onOpenGrowth={(nextAge) => navigate(`/character/${id}/growth/${nextAge}${search}`)}
        />
      </div>

      <div className="mt-[80px] space-y-8">
        <DetailSection title="성격" blocks={profile.personality_blocks.length > 0 ? profile.personality_blocks : character.personality_blocks} imageSrcs={character.image_srcs} tone="personality" />
        <DetailSection title="특징" blocks={profile.features_blocks.length > 0 ? profile.features_blocks : character.features_blocks} imageSrcs={character.image_srcs} tone="features" />
        <DetailSection title="프로필" blocks={profile.profile_blocks} imageSrcs={character.image_srcs} />
        <DetailSection title="설정" blocks={profile.settings_blocks} imageSrcs={character.image_srcs} />
        <DetailSection title="설정" blocks={profile.settings_blocks} imageSrcs={character.image_srcs} />
      </div>
    </main>
  );
}
