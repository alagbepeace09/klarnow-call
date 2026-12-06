import {
  ViewGrid, WarningCircle, WarningTriangle, Shop, Phone, PhoneIncome, PhonePaused, PhoneXmark, ReceivePounds, CoinsSwap, CalendarCheck, GraphUp, Hourglass, ShieldCheck, ShieldAlert,
  Settings, BadgeCheck, Tools, DataTransferBoth, MessageText, Mail, ArrowRight, NavArrowLeft, NavArrowRight, NavArrowDown, Xmark, Search, Menu, Eye, PauseWindow, Download, Plus, Check, Clock,
  Prohibition, Timer, LogOut, Lock, Group, MapPin, Wallet, Community, Activity
} from 'iconoir-react';

/* Back office icons, all from Iconoir (iconoir.com): one stroke weight, rounded ends, sized by the caller. */
const MAP = {
  overview: ViewGrid, issues: WarningCircle, businesses: Shop, numbers: Phone, payments: ReceivePounds, calls: PhoneIncome, bookings: CalendarCheck, usage: GraphUp, waitlist: Hourglass, audit: ShieldCheck, team: Settings,
  triangle: WarningTriangle, badge: BadgeCheck, tools: Tools, refund: CoinsSwap, forward: DataTransferBoth, message: MessageText, quiet: PhonePaused, stalled: Timer, suspended: Prohibition, system: ShieldAlert, allowance: PhoneXmark,
  alert: WarningCircle, check: Check, wrench: Tools, scale: CoinsSwap, route: DataTransferBoth, mail: Mail, arrow: ArrowRight, back: NavArrowLeft, next: NavArrowRight, chev: NavArrowDown, close: Xmark, search: Search,
  dots: Menu, eye: Eye, pause: PauseWindow, doc: Download, plus: Plus, clock: Clock, out: LogOut, lock: Lock, people: Group, pin: MapPin, wallet: Wallet, community: Community, activity: Activity, shield: ShieldCheck
};

export default function Icon({ name, size, className = '', style, strokeWidth }) {
  const C = MAP[name] || WarningCircle;
  const px = typeof size === 'number' ? size : size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  return <C className={'bi' + (className ? ' ' + className : '')} width={px} height={px} strokeWidth={strokeWidth || 1.6} style={style} aria-hidden="true" focusable="false" />;
}
