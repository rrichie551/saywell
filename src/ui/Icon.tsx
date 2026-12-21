import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'mic' | 'stop' | 'copy' | 'share' | 'speaker' | 'notes' | 'gear' | 'close' | 'check' | 'back'
  | 'chevron' | 'search' | 'trash' | 'plus' | 'pencil' | 'lock' | 'phone' | 'heart' | 'mail' | 'globe' | 'text' | 'file' | 'pause';

type Props = { name: IconName; size?: number; color: string; stroke?: number };

/** Hand-drawn line icons on a 24 grid, rounded caps, drawn to match Atkinson's open shapes. */
export function Icon({ name, size = 26, color, stroke = 2 }: Props) {
  const p = { stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const body = (() => {
    switch (name) {
      case 'mic': return (<>
        <Rect x={8.5} y={2.75} width={7} height={12} rx={3.5} {...p} />
        <Path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v2.75M8.75 21.25h6.5" {...p} />
      </>);
      case 'stop': return <Rect x={6} y={6} width={12} height={12} rx={3} fill={color} />;
      case 'pause': return (<><Rect x={6.5} y={5} width={3.5} height={14} rx={1.4} fill={color} /><Rect x={14} y={5} width={3.5} height={14} rx={1.4} fill={color} /></>);
      case 'copy': return (<>
        <Rect x={8.25} y={8.25} width={12} height={12} rx={2.5} {...p} />
        <Path d="M15.75 8.25V6.25a2.5 2.5 0 0 0-2.5-2.5h-7a2.5 2.5 0 0 0-2.5 2.5v7a2.5 2.5 0 0 0 2.5 2.5h2" {...p} />
      </>);
      case 'share': return <Path d="M12 3.5v11.5M7.75 7.5 12 3.25l4.25 4.25M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" {...p} />;
      case 'speaker': return (<>
        <Path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" {...p} />
        <Path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.25 6.25a8 8 0 0 1 0 11.5" {...p} />
      </>);
      case 'notes': return (<>
        <Rect x={4.5} y={3} width={15} height={18} rx={3} {...p} />
        <Path d="M8.5 8h7M8.5 12h7M8.5 16h4" {...p} />
      </>);
      case 'gear': return (<>
        <Circle cx={12} cy={12} r={3.1} {...p} />
        <Path d="M12 2.75v2.1M12 19.15v2.1M21.25 12h-2.1M4.85 12h-2.1M18.54 5.46l-1.49 1.49M6.95 17.05l-1.49 1.49M18.54 18.54l-1.49-1.49M6.95 6.95 5.46 5.46" {...p} />
        <Circle cx={12} cy={12} r={6.6} {...p} />
      </>);
      case 'close': return <Path d="M6 6l12 12M18 6 6 18" {...p} />;
      case 'check': return <Path d="M4.75 12.75 9.5 17.5 19.25 7" {...p} />;
      case 'back': return <Path d="M14.75 5.5 8.25 12l6.5 6.5" {...p} />;
      case 'chevron': return <Path d="M9.25 5.5 15.75 12l-6.5 6.5" {...p} />;
      case 'search': return (<><Circle cx={10.5} cy={10.5} r={6.25} {...p} /><Path d="m15.25 15.25 4.75 4.75" {...p} /></>);
      case 'trash': return <Path d="M4.5 6.75h15M9.5 6.5V4.75h5V6.5M6.5 6.75l.9 12.1a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.9-12.1M10 10.5v6M14 10.5v6" {...p} />;
      case 'plus': return <Path d="M12 5v14M5 12h14" {...p} />;
      case 'pencil': return <Path d="M4.5 19.5 5.4 15.6 15.8 5.2a2.12 2.12 0 0 1 3 3L8.4 18.6zM13.75 7.25l3 3" {...p} />;
      case 'lock': return (<><Rect x={5} y={10.5} width={14} height={10} rx={2.5} {...p} /><Path d="M8.25 10.5V7.75a3.75 3.75 0 0 1 7.5 0v2.75" {...p} /></>);
      case 'phone': return (<><Rect x={6.5} y={2.75} width={11} height={18.5} rx={2.75} {...p} /><Path d="M10.5 18h3" {...p} /></>);
      case 'heart': return <Path d="M12 19.75s-7.25-4.4-7.25-9.6A4.15 4.15 0 0 1 12 7.7a4.15 4.15 0 0 1 7.25 2.45c0 5.2-7.25 9.6-7.25 9.6z" {...p} />;
      case 'mail': return (<><Rect x={3.5} y={5.5} width={17} height={13} rx={2.5} {...p} /><Path d="m4.5 7.25 7.5 5.5 7.5-5.5" {...p} /></>);
      case 'globe': return (<><Circle cx={12} cy={12} r={8.5} {...p} /><Path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5z" {...p} /></>);
      case 'text': return <Path d="M4.5 18.5 9 6.5l4.5 12M6.1 14.25h5.8M14.75 18.5l2.9-7.5 2.85 7.5M15.6 16.25h4.1" {...p} />;
      case 'file': return (<><Path d="M14 3.5H7.5a2.5 2.5 0 0 0-2.5 2.5v12a2.5 2.5 0 0 0 2.5 2.5h9a2.5 2.5 0 0 0 2.5-2.5V8.5z" {...p} /><Path d="M14 3.5v5h5" {...p} /></>);
    }
  })();
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}

/** The Saywell mark: a speech bubble with written lines and a warm cursor, same as the app icon. */
export function Mark({ size = 40, bg, fg }: { size?: number; bg: string; fg: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Path d="M232 452c0-139 125-236 280-236s280 97 280 236-125 236-280 236c-30 0-59-3-86-10L276 772l40-140c-53-46-84-108-84-180z" fill={bg} transform="translate(-60 -40) scale(1.12)" />
      <Rect x={345} y={386} width={336} height={43} rx={21.5} fill={fg} />
      <Rect x={345} y={486} width={220} height={43} rx={21.5} fill={fg} />
      <Rect x={592} y={473} width={31} height={69} rx={15.5} fill="#C9583D" />
    </Svg>
  );
}
