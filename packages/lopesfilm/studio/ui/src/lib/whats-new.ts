/**
 * What this release brings, said to the person after an update, in every language Studio speaks (a release without them
 * all does not compile), grouped as new, improved and fixed. Only this release's: the dialog tells what the version now
 * running brings, and the changelog on GitHub keeps every release's.
 *
 * Written when a release is made (the "Version packages" pull request), in place of the release before's: the
 * changesets say everything that changed, for the changelog; these say every change a person would notice, in their
 * words, one line each (at most 24). A version without them fails the tests (whats-new.test.ts), so that pull request
 * cannot be merged until they are written.
 *
 * After an update they appear once (Studio's prefs keep `seenVersion`). A new install shows none: there is nothing it
 * was updated from.
 */
import type { Language } from '@/i18n';

export type NoteKind = 'new' | 'improved' | 'fixed';
export interface ReleaseNote { kind: NoteKind; text: string }
export interface ReleaseNotes { version: string; date: string; notes: Record<Exclude<Language, 'pt-BR'>, ReleaseNote[]> & Partial<Record<'pt-BR', ReleaseNote[]>> }

export const RELEASE: ReleaseNotes = {
  "version": "0.3.240",
  "date": "2026-12-16",
  "notes": {
    "en": [
      {
        "kind": "new",
        "text": "Poster reels (a voice-over as editorial posters), paper collage animation, a face-tracking frame with pinned words, a satin ribbon round the person, and putting the person in a new room."
      },
      {
        "kind": "new",
        "text": "More depth pieces: a glowing ring orbiting the person, a huge word behind the head with a glass tag, and glass cards fanned in front of them."
      },
      {
        "kind": "new",
        "text": "Studio look: Program and Source monitors (the raw take beside the edit), a LIVE dot and timecode, the agent's state by the project name, and a status bar with frame, fps and each core's load."
      },
      {
        "kind": "new",
        "text": "Captions behind you: one button on a video clip removes the background and puts the presenter over the captions. Refine the edge with Mask."
      },
      {
        "kind": "new",
        "text": "Depth, Cinematic and Anime skills: text spiralling round a person in 3D, inflated 3D words, a comment-reply opener, film bars and grain, anime speed lines and impact frames."
      },
      {
        "kind": "improved",
        "text": "Discover lists 79 skills, now with cinematic grading, transitions, motion, 3D, drawn cartoons and talking-head editing."
      },
      {
        "kind": "fixed",
        "text": "Studio no longer opens in the browser when the agent opens a project, and takes in one project no longer become separate projects."
      }
    ],
    "pt-BR": [
      {
        "kind": "new",
        "text": "Poster reel (a narração vira pôsteres editoriais), animação de colagem de papel, mira que segue o rosto com palavras presas, fita em volta da pessoa e trocar o ambiente atrás dela."
      },
      {
        "kind": "new",
        "text": "Mais peças de profundidade: anel de luz em órbita da pessoa, palavra gigante atrás da cabeça com etiqueta de vidro e cards de vidro em leque na frente dela."
      },
      {
        "kind": "new",
        "text": "Visual de estúdio: monitores Programa e Fonte (o bruto ao lado da edição), ponto AO VIVO e timecode, o estado da IA ao lado do nome do projeto e uma barra com quadro, qps e o uso de cada núcleo."
      },
      {
        "kind": "new",
        "text": "Legendas atrás de você: um botão no clipe de vídeo remove o fundo e põe o apresentador por cima das legendas. Ajuste a borda com Máscara."
      },
      {
        "kind": "new",
        "text": "Skills de Profundidade, Cinematográfico e Anime: texto em espiral 3D em volta da pessoa, letras 3D infladas, abertura respondendo comentário, faixas e grão de cinema, linhas de velocidade e impact frames."
      },
      {
        "kind": "improved",
        "text": "O Descobrir lista 79 skills, agora com cor de cinema, transições, motion, 3D, desenho animado e edição de vídeos falados."
      },
      {
        "kind": "fixed",
        "text": "O Studio não abre mais no navegador quando a IA abre um projeto, e takes de um projeto não viram projetos separados."
      }
    ],
    "es": [
      {
        "kind": "new",
        "text": "Reels de pósters (la voz en off como pósters editoriales), animación de collage de papel, un marco que sigue la cara con palabras, una cinta alrededor de la persona y llevarla a otra habitación."
      },
      {
        "kind": "new",
        "text": "Más piezas de profundidad: un anillo de luz que orbita a la persona, una palabra enorme detrás de la cabeza con etiqueta de vidrio y tarjetas de vidrio en abanico delante."
      },
      {
        "kind": "new",
        "text": "Aspecto de estudio: monitores Programa y Fuente (la toma en bruto junto a la edición), punto EN VIVO y código de tiempo, el estado del agente junto al proyecto y una barra con fotograma, fps y carga de cada núcleo."
      },
      {
        "kind": "new",
        "text": "Subtítulos detrás de ti: un botón en el clip de vídeo quita el fondo y pone al presentador sobre los subtítulos. Ajusta el borde con Máscara."
      },
      {
        "kind": "new",
        "text": "Skills de Profundidad, Cine y Anime: texto en espiral 3D alrededor de una persona, letras 3D infladas, apertura respondiendo un comentario, franjas y grano de cine, líneas de velocidad e impact frames."
      },
      {
        "kind": "improved",
        "text": "Descubrir muestra 79 skills, ahora con color de cine, transiciones, motion, 3D, dibujos animados y edición de vídeos hablados."
      },
      {
        "kind": "fixed",
        "text": "Studio ya no se abre en el navegador cuando el agente abre un proyecto, y las tomas de un proyecto ya no se vuelven proyectos aparte."
      }
    ],
    "zh-CN": [
      {
        "kind": "new",
        "text": "海报短片（旁白变成编辑风海报）、纸拼贴动画、跟踪人脸的取景框与文字、环绕人物的缎带，以及给人物换背景房间。"
      },
      {
        "kind": "new",
        "text": "更多景深元素：环绕人物的光环、头后的超大文字与玻璃标签、在人物前方扇形展开的玻璃卡片。"
      },
      {
        "kind": "new",
        "text": "工作室外观：节目与源监视器（原片与剪辑并排）、直播红点与时间码、项目名旁的智能体状态，以及显示帧、帧率和每个核心负载的状态栏。"
      },
      {
        "kind": "new",
        "text": "字幕在人物身后：视频片段上一个按钮即可去除背景，把主持人放在字幕上方。用蒙版修整边缘。"
      },
      {
        "kind": "new",
        "text": "景深、电影感和动漫技能：环绕人物的 3D 螺旋文字、充气 3D 字、回复评论的开场、电影黑边与颗粒、动漫速度线和冲击帧。"
      },
      {
        "kind": "improved",
        "text": "发现页列出 79 个技能，新增电影调色、转场、动效、3D、手绘动画和口播剪辑。"
      },
      {
        "kind": "fixed",
        "text": "智能体打开项目时 Studio 不再在浏览器中打开，同一项目的多个镜头不再变成单独的项目。"
      }
    ],
    "ja": [
      {
        "kind": "new",
        "text": "ポスターリール（ナレーションを編集デザインのポスターに）、紙のコラージュアニメ、顔を追うフレームと文字、人物を巻くリボン、人物を別の部屋へ。"
      },
      {
        "kind": "new",
        "text": "奥行きの素材を追加：人物を周回する光のリング、頭の後ろの巨大な文字とガラスのタグ、手前に扇状に並ぶガラスのカード。"
      },
      {
        "kind": "new",
        "text": "スタジオ風の見た目：プログラムとソースのモニター（元素材と編集を並べて）、ライブの赤い点とタイムコード、プロジェクト名の横にエージェントの状態、フレーム・fps・各コアの負荷を示すステータスバー。"
      },
      {
        "kind": "new",
        "text": "字幕を人物の後ろに：動画クリップのボタンひとつで背景を消し、出演者を字幕の上に重ねます。境界はマスクで調整。"
      },
      {
        "kind": "new",
        "text": "奥行き・シネマティック・アニメのスキル：人物を囲む 3D のらせん文字、ふくらんだ 3D 文字、コメント返信のオープニング、シネスコの黒帯とグレイン、集中線とインパクトフレーム。"
      },
      {
        "kind": "improved",
        "text": "探すに 79 のスキル。映画的なカラー、トランジション、モーション、3D、手描きアニメ、トーク動画の編集を追加。"
      },
      {
        "kind": "fixed",
        "text": "エージェントがプロジェクトを開いてもブラウザで開かなくなり、同じプロジェクトのテイクが別プロジェクトにならなくなりました。"
      }
    ],
    "ko": [
      {
        "kind": "new",
        "text": "포스터 릴(내레이션을 에디토리얼 포스터로), 종이 콜라주 애니메이션, 얼굴을 따라가는 프레임과 글자, 인물을 감싸는 리본, 인물을 다른 방으로 옮기기."
      },
      {
        "kind": "new",
        "text": "깊이 요소 추가: 인물 주위를 도는 빛의 고리, 머리 뒤의 큰 글자와 유리 태그, 앞에 부채꼴로 펼쳐지는 유리 카드."
      },
      {
        "kind": "new",
        "text": "스튜디오 화면: 프로그램과 소스 모니터(원본과 편집본을 나란히), 라이브 빨간 점과 타임코드, 프로젝트 이름 옆 에이전트 상태, 프레임·fps·코어별 부하를 보여 주는 상태 표시줄."
      },
      {
        "kind": "new",
        "text": "자막을 인물 뒤로: 영상 클립의 버튼 하나로 배경을 지우고 진행자를 자막 위에 올립니다. 가장자리는 마스크로 다듬으세요."
      },
      {
        "kind": "new",
        "text": "깊이, 시네마틱, 애니메이션 스킬: 인물을 감싸는 3D 나선 문구, 부풀린 3D 글자, 댓글 답장 오프닝, 시네마 레터박스와 그레인, 집중선과 임팩트 프레임."
      },
      {
        "kind": "improved",
        "text": "찾아보기에 스킬 79개. 영화 같은 색보정, 전환, 모션, 3D, 손그림 애니메이션, 토크 영상 편집이 추가되었습니다."
      },
      {
        "kind": "fixed",
        "text": "에이전트가 프로젝트를 열어도 더 이상 브라우저에서 열리지 않고, 한 프로젝트의 테이크가 별도 프로젝트가 되지 않습니다."
      }
    ]
  }
};

/** -1, 0 or 1 as `a` is older than, the same as or newer than `b` (x.y.z; a pre-release is older than its release). */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string) => {
    const at = v.indexOf('-');
    return { parts: (at < 0 ? v : v.slice(0, at)).split('.').map((n) => Number(n) || 0), pre: at < 0 ? '' : v.slice(at + 1) };
  };
  const x = parse(a), y = parse(b);
  for (let i = 0; i < 3; i++) {
    const d = (x.parts[i] ?? 0) - (y.parts[i] ?? 0);
    if (d) return Math.sign(d);
  }
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return Math.sign(x.pre.localeCompare(y.pre, 'en', { numeric: true }));
}

/** This release's notes when `version` is this release, else null. */
export function releaseNotes(version: string, release: ReleaseNotes = RELEASE): ReleaseNotes | null {
  return compareVersions(release.version, version) === 0 ? release : null;
}

/** Said on the window to show this release's notes again (Settings → About, Developer's preview). */
export const WHATS_NEW_EVENT = 'lopesfilm:whats-new';
export function showWhatsNew(): void {
  window.dispatchEvent(new CustomEvent(WHATS_NEW_EVENT));
}

/**
 * The notes written on the Lopes updates site (a line each: `+` new, `~` improved, `!` fixed, any other line is
 * taken as new), as the same shape the dialog shows. They are in one language, the one written, for every language.
 */
export function releaseFromSite(version: string, raw: string, date: string = new Date().toISOString().slice(0, 10)): ReleaseNotes | null {
  const notes: ReleaseNote[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const s = line.trim();
    if (!s) continue;
    const m = /^([+~!])\s*(.+)$/.exec(s);
    notes.push({ kind: m ? (m[1] === '+' ? 'new' : m[1] === '~' ? 'improved' : 'fixed') : 'new', text: (m ? m[2] : s).slice(0, 400) });
    if (notes.length >= 24) break;
  }
  if (!notes.length) return null;
  return { version, date, notes: { en: notes, 'zh-CN': notes, ja: notes, ko: notes, es: notes, 'pt-BR': notes } };
}
