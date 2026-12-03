import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  siApplemusic, siBandcamp, siBehance, siBluesky, siCalendly, siCounterstrike, siDiscord,
  siDota2, siDribbble, siFacebook, siFortnite, siGithub, siInstagram, siKick,
  siLeagueoflegends, siLine, siMedium, siMessenger, siPayoneer, siPaypal, siPinterest,
  siPubg, siReddit, siRoblox, siSignal, siSnapchat, siSoundcloud, siSpotify, siSteam,
  siTelegram, siThreads, siTiktok, siTumblr, siTwitch, siValorant, siViber, siVimeo,
  siWhatsapp, siWise, siX, siYoutube, siWechat,
} from 'simple-icons'
import { isSupabaseConfigured, requireSupabase, setRememberSession, supabase } from './lib/supabase'
import syntapLogo from './assets/syntap.png'
import './App.css'

const AuthContext = createContext(null)
const SOCIAL_PLATFORMS = [
  { name: 'Facebook', category: 'Popular networks', icon: siFacebook, hosts: ['facebook.com', 'fb.com'], route: (name) => `https://www.facebook.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Instagram', category: 'Popular networks', icon: siInstagram, hosts: ['instagram.com'], route: (name) => `https://www.instagram.com/${name}/`, parse: (url) => url.pathname.split('/').filter(Boolean)[0], validate: (name) => /^[A-Za-z0-9._]{1,30}$/.test(name) },
  { name: 'TikTok', category: 'Popular networks', icon: siTiktok, hosts: ['tiktok.com'], route: (name) => `https://www.tiktok.com/@${name}`, parse: (url) => url.pathname.match(/^\/@([^/]+)/)?.[1], validate: (name) => /^[A-Za-z0-9._]{2,24}$/.test(name) },
  { name: 'X', category: 'Popular networks', icon: siX, hosts: ['x.com', 'twitter.com'], route: (name) => `https://x.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0], validate: (name) => /^[A-Za-z0-9_]{1,15}$/.test(name) },
  { name: 'Threads', category: 'Popular networks', icon: siThreads, hosts: ['threads.net'], route: (name) => `https://www.threads.net/@${name}`, parse: (url) => url.pathname.match(/^\/@([^/]+)/)?.[1] },
  { name: 'Snapchat', category: 'Popular networks', icon: siSnapchat, hosts: ['snapchat.com'], route: (name) => `https://www.snapchat.com/add/${name}`, parse: (url) => url.pathname.match(/^\/add\/([^/]+)/)?.[1] },
  { name: 'Pinterest', category: 'Popular networks', icon: siPinterest, hosts: ['pinterest.com'], route: (name) => `https://www.pinterest.com/${name}/`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Reddit', category: 'Popular networks', icon: siReddit, hosts: ['reddit.com'], route: (name) => `https://www.reddit.com/user/${name}/`, parse: (url) => url.pathname.match(/^\/user\/([^/]+)/i)?.[1] },
  { name: 'Tumblr', category: 'Popular networks', icon: siTumblr, hosts: ['tumblr.com'], route: (name) => `https://${name}.tumblr.com`, parse: (url) => url.hostname.endsWith('.tumblr.com') ? url.hostname.slice(0, -'.tumblr.com'.length) : null },
  { name: 'Bluesky', category: 'Popular networks', icon: siBluesky, hosts: ['bsky.app'], route: (name) => `https://bsky.app/profile/${name}`, parse: (url) => url.pathname.match(/^\/profile\/([^/]+)/)?.[1] },
  { name: 'LinkedIn', category: 'Professional networks', icon: null, bootstrapIcon: 'linkedin', hosts: ['linkedin.com'], route: (name) => `https://www.linkedin.com/in/${name}/`, parse: (url) => url.pathname.match(/^\/(?:in|company)\/([^/]+)/i)?.[1] },
  { name: 'GitHub', category: 'Professional networks', icon: siGithub, hosts: ['github.com'], route: (name) => `https://github.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Behance', category: 'Professional networks', icon: siBehance, hosts: ['behance.net'], route: (name) => `https://www.behance.net/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Dribbble', category: 'Professional networks', icon: siDribbble, hosts: ['dribbble.com'], route: (name) => `https://dribbble.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Medium', category: 'Professional networks', icon: siMedium, hosts: ['medium.com'], route: (name) => `https://medium.com/@${name}`, parse: (url) => url.pathname.match(/^\/@([^/]+)/)?.[1] },
  { name: 'WhatsApp', category: 'Messaging and communities', icon: siWhatsapp, hosts: ['wa.me', 'whatsapp.com'], route: (name) => `https://wa.me/${name.replace(/\D/g, '')}`, parse: (url) => url.hostname === 'wa.me' ? url.pathname.split('/').filter(Boolean)[0] : null, validate: (name) => /^\+?[\d\s().-]{7,24}$/.test(name) },
  { name: 'Telegram', category: 'Messaging and communities', icon: siTelegram, hosts: ['t.me', 'telegram.me'], route: (name) => `https://t.me/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Viber', category: 'Messaging and communities', icon: siViber, hosts: ['vb.me', 'invite.viber.com'], urlOnly: true, example: 'https://vb.me/your-invite', hint: 'Viber links need an invite or profile URL.' },
  { name: 'Messenger', category: 'Messaging and communities', icon: siMessenger, hosts: ['m.me'], route: (name) => `https://m.me/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Discord', category: 'Messaging and communities', icon: siDiscord, hosts: ['discord.gg', 'discord.com'], urlOnly: true, example: 'https://discord.gg/invite-code', hint: 'Use a Discord invite URL.' },
  { name: 'LINE', category: 'Messaging and communities', icon: siLine, hosts: ['line.me'], route: (name) => `https://line.me/ti/p/~${name}`, parse: (url) => url.pathname.match(/\/ti\/p\/~?([^/]+)/)?.[1] },
  { name: 'Signal', category: 'Messaging and communities', icon: siSignal, hosts: ['signal.me'], urlOnly: true, example: 'https://signal.me/#p/+15551234567', hint: 'Signal share links require a full signal.me URL.' },
  { name: 'Slack', category: 'Messaging and communities', icon: null, bootstrapIcon: 'slack', hosts: ['slack.com'], urlOnly: true, example: 'https://workspace.slack.com/team/member', hint: 'Slack profile links are workspace-specific.' },
  { name: 'Skype', category: 'Messaging and communities', icon: null, bootstrapIcon: 'skype', hosts: ['skype.com'], urlOnly: true, example: 'https://join.skype.com/invite-code', hint: 'Use a Skype invite or profile URL.' },
  { name: 'WeChat', category: 'Messaging and communities', icon: siWechat, hosts: ['wechat.com'], urlOnly: true, example: 'https://u.wechat.com/profile-link', hint: 'WeChat profile links require the full shared URL.' },
  { name: 'YouTube', category: 'Music, video, and content', icon: siYoutube, hosts: ['youtube.com', 'youtu.be'], route: (name) => `https://www.youtube.com/@${name}`, parse: (url) => url.pathname.match(/^\/@([^/]+)/)?.[1] },
  { name: 'Spotify', category: 'Music, video, and content', icon: siSpotify, hosts: ['open.spotify.com'], route: (name) => `https://open.spotify.com/user/${name}`, parse: (url) => url.pathname.match(/^\/user\/([^/]+)/)?.[1], example: 'Spotify user ID or profile URL' },
  { name: 'SoundCloud', category: 'Music, video, and content', icon: siSoundcloud, hosts: ['soundcloud.com'], route: (name) => `https://soundcloud.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Twitch', category: 'Music, video, and content', icon: siTwitch, hosts: ['twitch.tv'], route: (name) => `https://www.twitch.tv/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Vimeo', category: 'Music, video, and content', icon: siVimeo, hosts: ['vimeo.com'], route: (name) => `https://vimeo.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Apple Music', category: 'Music, video, and content', icon: siApplemusic, hosts: ['music.apple.com'], route: (name) => `https://music.apple.com/profile/${name}`, parse: (url) => url.pathname.match(/^\/profile\/([^/]+)/)?.[1], example: 'Apple Music profile ID or URL' },
  { name: 'Bandcamp', category: 'Music, video, and content', icon: siBandcamp, hosts: ['bandcamp.com'], route: (name) => `https://${name}.bandcamp.com`, parse: (url) => url.hostname.endsWith('.bandcamp.com') ? url.hostname.slice(0, -'.bandcamp.com'.length) : null },
  { name: 'Kick', category: 'Music, video, and content', icon: siKick, hosts: ['kick.com'], route: (name) => `https://kick.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Calendly', category: 'Other platforms', icon: siCalendly, hosts: ['calendly.com'], route: (name) => `https://calendly.com/${name}`, parse: (url) => url.pathname.split('/').filter(Boolean)[0] },
  { name: 'Other', category: 'Other platforms', icon: null, bootstrapIcon: 'link', urlOnly: true, example: 'https://example.com/your-profile', hint: 'Enter the complete public profile URL.' },
]
const PAYMENT_PROVIDERS = [
  { name: 'GCash', category: 'Philippine e-wallets', color: '#007DFE', identifierLabel: 'GCash mobile number', identifierPlaceholder: '09XX XXX XXXX' },
  { name: 'Maya', category: 'Philippine e-wallets', color: '#00A86B', identifierLabel: 'Maya mobile number or account ID', identifierPlaceholder: 'Mobile number or account ID' },
  { name: 'GoTyme', category: 'Philippine e-wallets', color: '#0072CE', identifierLabel: 'Account number or mobile number', identifierPlaceholder: 'Account number or mobile number' },
  { name: 'GrabPay', category: 'Philippine e-wallets', color: '#00B14F', identifierLabel: 'GrabPay mobile number', identifierPlaceholder: 'Mobile number' },
  { name: 'ShopeePay', category: 'Philippine e-wallets', color: '#EE4D2D', identifierLabel: 'ShopeePay mobile number', identifierPlaceholder: 'Mobile number' },
  { name: 'MariBank', category: 'Philippine banks', color: '#E8453C', identifierLabel: 'MariBank account number', identifierPlaceholder: 'Account number' },
  { name: 'SeaBank', category: 'Philippine banks', color: '#00AEEF', identifierLabel: 'SeaBank account number', identifierPlaceholder: 'Account number' },
  { name: 'CIMB Bank', category: 'Philippine banks', color: '#7A2B8F', identifierLabel: 'CIMB account number', identifierPlaceholder: 'Account number' },
  { name: 'UnionBank', category: 'Philippine banks', color: '#F26722', identifierLabel: 'UnionBank account number', identifierPlaceholder: 'Account number' },
  { name: 'BDO', category: 'Philippine banks', color: '#003A70', identifierLabel: 'BDO account number', identifierPlaceholder: 'Account number' },
  { name: 'BPI', category: 'Philippine banks', color: '#C41230', identifierLabel: 'BPI account number', identifierPlaceholder: 'Account number' },
  { name: 'Metrobank', category: 'Philippine banks', color: '#003B70', identifierLabel: 'Metrobank account number', identifierPlaceholder: 'Account number' },
  { name: 'RCBC', category: 'Philippine banks', color: '#F15A24', identifierLabel: 'RCBC account number', identifierPlaceholder: 'Account number' },
  { name: 'PNB', category: 'Philippine banks', color: '#00529B', identifierLabel: 'PNB account number', identifierPlaceholder: 'Account number' },
  { name: 'Security Bank', category: 'Philippine banks', color: '#E31837', identifierLabel: 'Security Bank account number', identifierPlaceholder: 'Account number' },
  { name: 'Landbank', category: 'Philippine banks', color: '#006B3F', identifierLabel: 'Landbank account number', identifierPlaceholder: 'Account number' },
  { name: 'China Bank', category: 'Philippine banks', color: '#C8102E', identifierLabel: 'China Bank account number', identifierPlaceholder: 'Account number' },
  { name: 'EastWest Bank', category: 'Philippine banks', color: '#00529B', identifierLabel: 'EastWest Bank account number', identifierPlaceholder: 'Account number' },
  { name: 'PSBank', category: 'Philippine banks', color: '#00529B', identifierLabel: 'PSBank account number', identifierPlaceholder: 'Account number' },
  { name: 'Bank of Commerce', category: 'Philippine banks', color: '#003B71', identifierLabel: 'Bank of Commerce account number', identifierPlaceholder: 'Account number' },
  { name: 'Other Philippine bank', category: 'Philippine banks', color: '#596579', identifierLabel: 'Account number', identifierPlaceholder: 'Account number' },
  { name: 'PayPal', category: 'International payment platforms', color: '#003087', icon: siPaypal, identifierLabel: 'PayPal email or payment ID', identifierPlaceholder: 'Email address or PayPal ID', linkLabel: 'PayPal payment link' },
  { name: 'Wise', category: 'International payment platforms', color: '#9FE870', icon: siWise, identifierLabel: 'Wise email or account details', identifierPlaceholder: 'Email address or account details' },
  { name: 'Payoneer', category: 'International payment platforms', color: '#FF4800', icon: siPayoneer, identifierLabel: 'Payoneer email or payment ID', identifierPlaceholder: 'Email address or payment ID' },
  { name: 'Other international service', category: 'International payment platforms', color: '#596579', identifierLabel: 'Account number or payment identifier', identifierPlaceholder: 'Account number, email, or ID', linkLabel: 'Payment link' },
]
const MAX_PAYMENT_METHODS = 2
const GAMING_PLATFORMS = [
  { name: 'VALORANT', category: 'Competitive and tactical games', color: '#FA4454', icon: siValorant, identifierLabel: 'Riot ID (Name#Tag)', identifierPlaceholder: 'Name#Tag', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Counter-Strike 2', category: 'Competitive and tactical games', color: '#DE9B35', icon: siCounterstrike, identifierLabel: 'Steam ID or profile name', identifierPlaceholder: 'Steam ID or profile name', displayNameLabel: 'In-game name', profileUrlLabel: 'Steam profile URL' },
  { name: 'Apex Legends', category: 'Competitive and tactical games', color: '#D83B3B', identifierLabel: 'EA ID', identifierPlaceholder: 'EA ID', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Overwatch 2', category: 'Competitive and tactical games', color: '#F99E1A', identifierLabel: 'BattleTag', identifierPlaceholder: 'Name#1234', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Rainbow Six Siege', category: 'Competitive and tactical games', color: '#D3AE37', identifierLabel: 'Ubisoft username', identifierPlaceholder: 'Ubisoft username', displayNameLabel: 'In-game name', serverLabel: 'Platform or region' },
  { name: 'Mobile Legends: Bang Bang', category: 'Mobile games', color: '#1C9BD1', identifierLabel: 'Player ID', identifierPlaceholder: 'Player ID', displayNameLabel: 'In-game name', serverLabel: 'Server ID' },
  { name: 'Call of Duty: Mobile', category: 'Mobile games', color: '#D6B54A', identifierLabel: 'UID', identifierPlaceholder: 'UID', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'PUBG Mobile', category: 'Mobile games', color: '#F3A712', icon: siPubg, identifierLabel: 'Player ID', identifierPlaceholder: 'Player ID', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Honor of Kings', category: 'Mobile games', color: '#C89E54', identifierLabel: 'Player ID', identifierPlaceholder: 'Player ID', displayNameLabel: 'In-game name', serverLabel: 'Server or region' },
  { name: 'League of Legends: Wild Rift', category: 'Mobile games', color: '#C89A42', identifierLabel: 'Riot ID (Name#Tag)', identifierPlaceholder: 'Name#Tag', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Free Fire', category: 'Mobile games', color: '#E88B24', identifierLabel: 'Player ID', identifierPlaceholder: 'Player ID', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Genshin Impact', category: 'Mobile games', color: '#8E73C9', identifierLabel: 'UID', identifierPlaceholder: 'UID', displayNameLabel: 'In-game name', serverLabel: 'Server' },
  { name: 'Honkai: Star Rail', category: 'Mobile games', color: '#8375D0', identifierLabel: 'UID', identifierPlaceholder: 'UID', displayNameLabel: 'In-game name', serverLabel: 'Server' },
  { name: 'Wuthering Waves', category: 'Mobile games', color: '#4CA6C7', identifierLabel: 'Player ID', identifierPlaceholder: 'Player ID', displayNameLabel: 'In-game name', serverLabel: 'Server' },
  { name: 'League of Legends', category: 'Other popular games', color: '#C89A42', icon: siLeagueoflegends, identifierLabel: 'Riot ID (Name#Tag)', identifierPlaceholder: 'Name#Tag', displayNameLabel: 'Summoner name', serverLabel: 'Region' },
  { name: 'Dota 2', category: 'Other popular games', color: '#B23A31', icon: siDota2, identifierLabel: 'Steam ID or profile name', identifierPlaceholder: 'Steam ID or profile name', displayNameLabel: 'In-game name', profileUrlLabel: 'Steam profile URL' },
  { name: 'Fortnite', category: 'Other popular games', color: '#4C9BDD', icon: siFortnite, identifierLabel: 'Epic Games display name', identifierPlaceholder: 'Epic Games display name', displayNameLabel: 'In-game name', serverLabel: 'Region' },
  { name: 'Minecraft', category: 'Other popular games', color: '#5D8F3D', identifierLabel: 'Username or player ID', identifierPlaceholder: 'Username or player ID', displayNameLabel: 'In-game name', serverLabel: 'Server' },
  { name: 'Roblox', category: 'Other popular games', color: '#111111', icon: siRoblox, identifierLabel: 'Roblox username', identifierPlaceholder: 'Username', displayNameLabel: 'Display name', profileUrlLabel: 'Roblox profile URL' },
  { name: 'Steam', category: 'Other popular games', color: '#171A21', icon: siSteam, identifierLabel: 'Steam ID or profile name', identifierPlaceholder: 'Steam ID or profile name', displayNameLabel: 'Profile name', profileUrlLabel: 'Steam profile URL' },
]
const PROFILE_BRAND_LOGOS = new Map([
  ...PAYMENT_PROVIDERS,
  ...GAMING_PLATFORMS,
].filter((item) => item.icon).map((item) => [item.name, item.icon]))
const RESERVED_PUBLIC_SLUGS = new Set(['login', 'register', 'my-card', 'account', 'admin', 'privacy', 'terms'])
const publicCardPath = (slug) => RESERVED_PUBLIC_SLUGS.has(slug) ? `/card/${slug}` : `/${slug}`
const publicCardUrl = (slug) => `${window.location.origin}${publicCardPath(slug)}`
const roleLandingPath = (role) => (role === 'admin' || role === true) ? '/admin/dashboard' : '/my-card'
const DEFAULT_SECTIONS = { about: true, contact: true, social: true, location: true, booking: true, showcase: true, payments: true, gaming: true }
const CURRENT_YEAR = new Date().getFullYear()
const DEFAULT_THEME_SETTINGS = {
  theme: 'light',
  primary: '#FFC107',
  button_style: 'gradient',
  button_shape: 'rounded',
  button_appearance: 'gradient',
  alignment: 'center',
  button_layout: 'default',
  profile_layout: 'large-profile',
  social_color_mode: 'brand',
}
const EMPTY_CARD = {
  full_name: '', job_title: '', company: '', bio: '', slug: '', profile_image: '',
  company_logo: '', cover_image: '', phone: '', email: '', whatsapp: '', website: '',
  address: '', map_url: '', booking_url: '', status: 'draft',
  theme_settings: DEFAULT_THEME_SETTINGS,
  section_settings: DEFAULT_SECTIONS,
  social_links: [],
  showcase_images: [],
  showcase_items: [],
  payment_methods: [],
  gaming_accounts: [],
}

function normalizeShowcaseItems(items, images = []) {
  const normalize = (source) => source.slice(0, 6).map((item) => {
    if (typeof item === 'string') return { image: item, title: '', description: '' }
    if (!item || typeof item.image !== 'string') return null
    return {
      image: item.image,
      title: typeof item.title === 'string' ? item.title : '',
      description: typeof item.description === 'string' ? item.description : '',
    }
  }).filter((item) => item?.image.trim())
  const normalizedItems = Array.isArray(items) ? normalize(items) : []
  return normalizedItems.length || !Array.isArray(images) ? normalizedItems : normalize(images)
}

function showcaseImagePaths(items) {
  return items.map(({ image }) => image)
}

function cardDisplayName(card) {
  return String(card?.full_name || '').trim() || 'Untitled profile'
}

function socialPlatformConfig(platform) {
  const key = String(platform || '').trim().toLowerCase()
  const canonicalName = key === 'twitter' ? 'x' : key === 'line' ? 'line' : key
  return SOCIAL_PLATFORMS.find((item) => item.name.toLowerCase() === canonicalName)
}

function socialPlatformName(platform) {
  return socialPlatformConfig(platform)?.name || String(platform || '').trim()
}

function normalizeSocialUrl(value, platform) {
  const raw = String(value || '').trim()
  const directUrl = safeWebUrl(raw)
  if (directUrl) return directUrl
  const config = socialPlatformConfig(platform)
  if (!raw || !/^[\w.-]+(?:\.[\w.-]+)+(?:\/|$)/.test(raw)) return null
  const candidate = safeWebUrl(`https://${raw}`)
  if (!candidate) return null
  if (!config?.hosts?.length) return candidate
  const hostname = new URL(candidate).hostname.toLowerCase()
  return config.hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)) ? candidate : null
}

function resolveSocialUrl(platform, value) {
  const raw = String(value || '').trim()
  if (!raw) return null
  const url = normalizeSocialUrl(raw, platform)
  if (url) return url
  const config = socialPlatformConfig(platform)
  if (!config?.route || config.urlOnly) return null
  const username = raw.replace(/^@/, '')
  if (!/^[\p{L}\p{N}._-]{1,100}$/u.test(username) || (config.validate && !config.validate(username))) return null
  return config.route(encodeURIComponent(username))
}

function socialInputValue(platform, value) {
  const raw = String(value || '')
  const config = socialPlatformConfig(platform)
  const url = normalizeSocialUrl(raw, platform)
  if (!url || !config?.parse) return raw
  const parsedUrl = new URL(url)
  const hostname = parsedUrl.hostname.toLowerCase()
  if (!config.hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))) return raw
  const username = config.parse(parsedUrl)
  if (!username) return raw
  try {
    return decodeURIComponent(username).replace(/^@/, '')
  } catch {
    return username.replace(/^@/, '')
  }
}

function SocialBrandIcon({ platform, size = 18 }) {
  const config = socialPlatformConfig(platform)
  if (config?.icon) {
    return <svg className="social-brand-logo" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path d={config.icon.path} /></svg>
  }
  return <Icon name={config?.bootstrapIcon || 'link'} size={size} />
}

function normalizePaymentMethods(items, assignMissingIds = false) {
  if (!Array.isArray(items)) return []
  return items.filter((item) => item && typeof item === 'object').map((item, index) => ({
    id: String(item.id || '') || (assignMissingIds ? crypto.randomUUID() : `payment-${index}`),
    provider: String(item.provider || ''),
    account_name: String(item.account_name || ''),
    identifier: String(item.identifier || ''),
    description: String(item.description || ''),
    payment_link: String(item.payment_link || ''),
    qr_image: String(item.qr_image || ''),
  }))
}

function normalizeGamingAccounts(items, assignMissingIds = false) {
  if (!Array.isArray(items)) return []
  return items.filter((item) => item && typeof item === 'object').map((item, index) => ({
    id: String(item.id || '') || (assignMissingIds ? crypto.randomUUID() : `game-${index}`),
    game: String(item.game || ''),
    player_id: String(item.player_id || ''),
    display_name: String(item.display_name || ''),
    server: String(item.server || ''),
    profile_url: String(item.profile_url || ''),
  }))
}

function paymentProviderConfig(provider) {
  return PAYMENT_PROVIDERS.find((item) => item.name.toLowerCase() === String(provider || '').trim().toLowerCase())
}

function gamingPlatformConfig(game) {
  return GAMING_PLATFORMS.find((item) => item.name.toLowerCase() === String(game || '').trim().toLowerCase())
}

function hasPaymentDetails(method) {
  return Boolean(method.account_name.trim() || method.identifier.trim() || method.description.trim()
    || method.payment_link.trim() || method.qr_image.trim())
}

function hasGamingDetails(account) {
  return Boolean(account.player_id.trim() || account.display_name.trim()
    || account.server.trim() || account.profile_url.trim())
}

function ProfileBrandMark({ name, kind }) {
  const config = kind === 'payment' ? paymentProviderConfig(name) : gamingPlatformConfig(name)
  const icon = PROFILE_BRAND_LOGOS.get(config?.name)
  const color = icon ? `#${icon.hex}` : (config?.color || '#596579')
  return <span className={`profile-brand-mark${icon ? ' has-brand-logo' : ''}`} style={{ '--profile-brand-color': color }} aria-hidden="true">
    {icon
      ? <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d={icon.path} /></svg>
      : <Icon name={kind === 'payment' ? 'wallet' : 'gamepad'} size={17} />}
  </span>
}

async function copyProfileIdentifier(value, onNotice) {
  try {
    await copyText(value)
    onNotice('Copied to clipboard!')
  } catch (copyError) {
    onNotice(`Could not copy: ${copyError.message}`)
  }
}

function ProfileAccountRow({ entry, kind, preview, onNotice, onOpenQr }) {
  const isPayment = kind === 'payment'
  const label = isPayment ? entry.provider : entry.game
  const config = isPayment ? paymentProviderConfig(label) : gamingPlatformConfig(label)
  const identifierLabel = isPayment
    ? config?.identifierLabel || 'Account number or payment identifier'
    : config?.identifierLabel || 'Player ID or username'
  const paymentLink = isPayment ? safeWebUrl(entry.payment_link) : null
  const profileLink = !isPayment ? safeWebUrl(entry.profile_url) : null
  return <details className="profile-account-item">
    <summary>
      <ProfileBrandMark name={label} kind={kind} />
      <strong>{label}</strong>
      <span className="profile-account-chevron"><Icon name="chevronDown" size={14} /></span>
    </summary>
    <div className="profile-account-details">
      {isPayment ? <>
        {entry.account_name.trim() && <p><span>Account name</span><strong>{entry.account_name}</strong></p>}
        {entry.identifier.trim() && <div className="profile-account-identifier">
          <span>{identifierLabel}</span>
          <div><strong>{entry.identifier}</strong><button type="button" className="profile-copy-button" onClick={() => copyProfileIdentifier(entry.identifier, onNotice)} disabled={preview} tabIndex={preview ? -1 : undefined} aria-label={`Copy ${identifierLabel}`}><Icon name="copy" size={14} /></button></div>
        </div>}
        {paymentLink && <p><span>Payment link</span><a href={paymentLink} target="_blank" rel="noopener noreferrer" tabIndex={preview ? -1 : undefined} onClick={(event) => { if (preview) event.preventDefault() }}>{paymentLink}</a></p>}
        {entry.description.trim() && <p><span>Note</span><strong>{entry.description}</strong></p>}
        {entry.qr_image.trim() && <button type="button" className="profile-qr-button" onClick={() => onOpenQr(entry.qr_image)}><Icon name="qr" size={15} /> View QR Code</button>}
      </> : <>
        {entry.display_name.trim() && <p><span>{config?.displayNameLabel || 'In-game name'}</span><strong>{entry.display_name}</strong></p>}
        {entry.player_id.trim() && <div className="profile-account-identifier">
          <span>{identifierLabel}</span>
          <div><strong>{entry.player_id}</strong><button type="button" className="profile-copy-button" onClick={() => copyProfileIdentifier(entry.player_id, onNotice)} disabled={preview} tabIndex={preview ? -1 : undefined} aria-label={`Copy ${identifierLabel}`}><Icon name="copy" size={14} /></button></div>
        </div>}
        {entry.server.trim() && <p><span>{config?.serverLabel || 'Server or region'}</span><strong>{entry.server}</strong></p>}
        {profileLink && <p><span>Profile</span><a href={profileLink} target="_blank" rel="noopener noreferrer" tabIndex={preview ? -1 : undefined} onClick={(event) => { if (preview) event.preventDefault() }}>{profileLink}</a></p>}
      </>}
    </div>
  </details>
}

function ProfileAccountsSection({ title, kind, entries, preview, onNotice, onOpenQr }) {
  if (!entries.length) return null
  const headingId = `profile-${kind}-heading`
  return <section className="profile-accounts-section" aria-labelledby={headingId}>
    <h2 id={headingId}>{title}</h2>
    <div className="profile-account-list">
      {entries.map((entry, index) => <ProfileAccountRow
        key={entry.id || `${kind}-${index}`}
        entry={entry}
        kind={kind}
        preview={preview}
        onNotice={onNotice}
        onOpenQr={onOpenQr}
      />)}
    </div>
  </section>
}

function EntryMoveControls({ index, count, onMove, onRemove, label }) {
  return <div className="profile-entry-controls">
    <button type="button" className="text-action" disabled={index === 0} onClick={() => onMove(index, -1)} aria-label={`Move ${label} up`}>Move up</button>
    <button type="button" className="text-action" disabled={index === count - 1} onClick={() => onMove(index, 1)} aria-label={`Move ${label} down`}>Move down</button>
    <button type="button" className="text-action danger-action" onClick={() => onRemove(index)} aria-label={`Remove ${label}`}>Remove</button>
  </div>
}

function PaymentMethodsEditor({ methods, onUpdate, onAdd, onMove, onRemove, onUploadQr, onRemoveQr }) {
  return <>
    <datalist id="payment-provider-options">{PAYMENT_PROVIDERS.map((provider) => <option key={provider.name} value={provider.name}>{provider.category}</option>)}</datalist>
    {methods.length === 0 && <p className="form-hint">No payment methods added. These details are optional.</p>}
    {methods.map((method, index) => {
      const config = paymentProviderConfig(method.provider)
      const rowLabel = method.provider || `payment method ${index + 1}`
      return <article className="profile-entry-editor" key={method.id}>
        <header><span className="profile-entry-title"><ProfileBrandMark name={method.provider} kind="payment" /><strong>{rowLabel}</strong></span><EntryMoveControls index={index} count={methods.length} onMove={onMove} onRemove={onRemove} label={rowLabel} /></header>
        <div className="profile-entry-fields">
          <label>Payment provider<input list="payment-provider-options" autoComplete="off" value={method.provider} onChange={(event) => onUpdate(index, 'provider', event.target.value)} maxLength="80" placeholder="Search or enter a provider" /></label>
          <label>Account name / account holder<input value={method.account_name} onChange={(event) => onUpdate(index, 'account_name', event.target.value)} maxLength="120" placeholder="Name on the account" /></label>
          <label>{config?.identifierLabel || 'Account number or payment identifier'}<input value={method.identifier} onChange={(event) => onUpdate(index, 'identifier', event.target.value)} maxLength="120" placeholder={config?.identifierPlaceholder || 'Account number, email, mobile, or ID'} /></label>
          {(config?.linkLabel || method.payment_link) && <label>{config?.linkLabel || 'Payment link'} <small className="optional-label">(Optional)</small><input type="url" value={method.payment_link} onChange={(event) => onUpdate(index, 'payment_link', event.target.value)} maxLength="500" placeholder="https://..." /></label>}
          <label className="field-full">Description <small className="optional-label">(Optional)</small><textarea rows="2" value={method.description} onChange={(event) => onUpdate(index, 'description', event.target.value)} maxLength="200" placeholder="Optional payment note" /></label>
        </div>
        <div className="profile-qr-upload">
          <div>{method.qr_image ? <><MediaImage path={method.qr_image} alt={`${rowLabel} QR code preview`} /><span>QR code added</span><button type="button" className="text-action danger-action" onClick={() => onRemoveQr(index)}>Remove QR</button></> : <span>No QR code added</span>}</div>
          <label className="button button-outline button-small">{method.qr_image ? 'Replace QR code' : 'Upload QR code'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => onUploadQr(event, index)} /></label>
        </div>
      </article>
    })}
    <button type="button" className="button button-outline button-small profile-add-entry" onClick={onAdd} disabled={methods.length >= MAX_PAYMENT_METHODS}><Icon name="plus" size={14} /> {methods.length >= MAX_PAYMENT_METHODS ? 'Maximum of 2 payment methods' : 'Add payment method'}</button>
    <p className="form-hint">Add up to 2 methods. QR images: JPEG, PNG, WebP, or GIF; maximum 2 MB each.</p>
  </>
}

function GamingAccountsEditor({ accounts, onUpdate, onAdd, onMove, onRemove }) {
  return <>
    <datalist id="gaming-platform-options">{GAMING_PLATFORMS.map((platform) => <option key={platform.name} value={platform.name}>{platform.category}</option>)}</datalist>
    {accounts.length === 0 && <p className="form-hint">No gaming accounts added. These details are optional.</p>}
    {accounts.map((account, index) => {
      const config = gamingPlatformConfig(account.game)
      const rowLabel = account.game || `gaming account ${index + 1}`
      return <article className="profile-entry-editor" key={account.id}>
        <header><span className="profile-entry-title"><ProfileBrandMark name={account.game} kind="gaming" /><strong>{rowLabel}</strong></span><EntryMoveControls index={index} count={accounts.length} onMove={onMove} onRemove={onRemove} label={rowLabel} /></header>
        <div className="profile-entry-fields">
          <label>Game<input list="gaming-platform-options" autoComplete="off" value={account.game} onChange={(event) => onUpdate(index, 'game', event.target.value)} maxLength="100" placeholder="Search or enter a game" /></label>
          <label>{config?.identifierLabel || 'Player ID or username'}<input value={account.player_id} onChange={(event) => onUpdate(index, 'player_id', event.target.value)} maxLength="120" placeholder={config?.identifierPlaceholder || 'Player ID, username, or game ID'} /></label>
          <label>{config?.displayNameLabel || 'In-game name'} <small className="optional-label">(Optional)</small><input value={account.display_name} onChange={(event) => onUpdate(index, 'display_name', event.target.value)} maxLength="120" placeholder="Display name" /></label>
          <label>{config?.serverLabel || 'Server or region'} <small className="optional-label">(Optional)</small><input value={account.server} onChange={(event) => onUpdate(index, 'server', event.target.value)} maxLength="100" placeholder="Server or region" /></label>
          {config?.profileUrlLabel && <label className="field-full">{config.profileUrlLabel} <small className="optional-label">(Optional)</small><input type="url" value={account.profile_url} onChange={(event) => onUpdate(index, 'profile_url', event.target.value)} maxLength="500" placeholder="https://..." /></label>}
        </div>
      </article>
    })}
    <button type="button" className="button button-outline button-small profile-add-entry" onClick={onAdd}><Icon name="plus" size={14} /> Add gaming account</button>
  </>
}

function PaymentQrLightbox({ path, signedUrl, onClose }) {
  const closeButton = useRef(null)
  useEffect(() => {
    if (!path) return undefined
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus?.()
    }
  }, [path, onClose])
  if (!path) return null
  return createPortal(<div className="profile-qr-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="profile-qr-dialog" role="dialog" aria-modal="true" aria-label="Payment QR code">
      <button ref={closeButton} type="button" className="profile-qr-close" onClick={onClose} aria-label="Close QR code"><Icon name="close" size={19} /></button>
      <MediaImage path={path} alt="Payment QR code" signedUrl={signedUrl} />
    </section>
  </div>, document.body)
}

function socialBrand(platform) {
  const config = socialPlatformConfig(platform)
  const bootstrapColors = { LinkedIn: '#0a66c2', Slack: '#611f69', Skype: '#00aff0', Other: '#555555' }
  const darkColors = { TikTok: '#ffffff', X: '#ffffff', GitHub: '#ffffff', Threads: '#ffffff', Tumblr: '#ffffff', Medium: '#ffffff' }
  return {
    ...config,
    color: config?.icon ? `#${config.icon.hex}` : bootstrapColors[config?.name] || '#555555',
    darkColor: darkColors[config?.name],
  }
}

function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return undefined
    let mounted = true
    let roleRequest = 0
    const checkRole = async (nextSession) => {
      const requestId = ++roleRequest
      if (!nextSession) {
        if (mounted && requestId === roleRequest) {
          setSession(null)
          setIsAdmin(false)
          setLoading(false)
        }
        return
      }
      if (mounted) {
        setSession(nextSession)
        setLoading(true)
      }
      const roleResult = await supabase.rpc('get_account_role')
      const fallbackResult = roleResult.error
        ? await supabase.rpc('is_admin')
        : null
      const role = roleResult.error
        ? (fallbackResult?.data === true ? 'admin' : 'customer')
        : (roleResult.data === 'admin' ? 'admin' : 'customer')
      if (mounted && requestId === roleRequest) {
        setIsAdmin(role === 'admin')
        setLoading(false)
      }
    }
    supabase.auth.getSession().then(({ data }) => checkRole(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      window.setTimeout(() => checkRole(nextSession), 0)
    })
    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(() => ({ session, isAdmin, loading }), [session, isAdmin, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function useAuth() {
  return useContext(AuthContext)
}

async function getRoleLandingPath(client) {
  const roleResult = await client.rpc('get_account_role')
  if (!roleResult.error) {
    if (roleResult.data === 'unknown') {
      throw new Error('This account is not authorized to access SynTap.')
    }
    return roleLandingPath(roleResult.data)
  }
  const fallback = await client.rpc('is_admin')
  if (fallback.error) throw fallback.error
  return roleLandingPath(fallback.data === true ? 'admin' : 'customer')
}

function Brand({ compact = false }) {
  return (
    <Link className={`brand${compact ? ' brand-compact' : ''}`} to="/" aria-label="SynTap home">
      <img src={syntapLogo} alt="" />
      {!compact && <span>SynTap</span>}
    </Link>
  )
}

function MediaImage({ path, alt, className, onLoad, onError, onClick, signedUrl, draggable }) {
  const [image, setImage] = useState({ path: '', url: '' })
  const onErrorRef = useRef(onError)
  useEffect(() => { onErrorRef.current = onError }, [onError])
  useEffect(() => {
    let active = true
    if (!path?.trim() || signedUrl !== undefined) return undefined
    if (safeWebUrl(path)) return undefined
    requireSupabase().storage.from('card-media').createSignedUrl(path, 3600).then(({ data, error }) => {
      if (error) {
        console.error('Could not load profile image:', error.message)
        onErrorRef.current?.()
        return
      }
      if (active) setImage({ path, url: data.signedUrl })
    })
    return () => { active = false }
  }, [path, signedUrl])
  const url = safeWebUrl(path) || (signedUrl !== undefined ? signedUrl : image.path === path ? image.url : '')
  return url ? <img className={className} src={url} alt={alt} onLoad={onLoad} onError={onError} onClick={onClick} draggable={draggable} /> : null
}

function PublicCover({ path, alt, onLoad, onError, signedUrl }) {
  const [loaded, setLoaded] = useState(false)
  const handleLoad = () => {
    setLoaded(true)
    onLoad()
  }
  const handleError = () => {
    setLoaded(false)
    onError()
  }
  if (!path?.trim()) return null
  return <div className={`public-cover${loaded ? ' public-cover-loaded' : ' public-cover-loading'}`} aria-hidden="true">
    <MediaImage path={path} alt={alt} onLoad={handleLoad} onError={handleError} signedUrl={signedUrl} />
  </div>
}

function PublicProfilePhoto({ path, name, signedUrl }) {
  const [failed, setFailed] = useState(false)
  const displayName = String(name || '').trim()
  if ((!path || failed) && !displayName) return null
  return <div className="public-profile-photo">
    {path && !failed ? <MediaImage path={path} alt={`${displayName || 'Profile'} photo`} onError={() => setFailed(true)} signedUrl={signedUrl} /> : <span>{displayName.slice(0, 1).toUpperCase()}</span>}
  </div>
}

function makeUploadPath(userId, file, cardId = null) {
  const cardFolder = cardId ? `${cardId}/` : ''
  return `${userId}/${cardFolder}${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
}

function ImageCropDialog({ file, field, onCancel, onApply }) {
  const viewportRef = useRef(null)
  const imageRef = useRef(null)
  const dragStart = useRef(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const ratio = field === 'cover_image' ? 3.4667 : 1
  const baseScale = imageSize.width && viewport.width
    ? Math.max(viewport.width / imageSize.width, viewport.height / imageSize.height)
    : 1
  const renderWidth = imageSize.width * baseScale * zoom
  const renderHeight = imageSize.height * baseScale * zoom
  const left = (viewport.width - renderWidth) / 2 + offset.x
  const top = (viewport.height - renderHeight) / 2 + offset.y

  useEffect(() => {
    const element = viewportRef.current
    if (!element) return undefined
    const observer = new ResizeObserver(([entry]) => {
      setViewport({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!file) return undefined
    const url = URL.createObjectURL(file)
    if (imageRef.current) imageRef.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  function clampOffset(next, nextZoom = zoom) {
    const width = imageSize.width * baseScale * nextZoom
    const height = imageSize.height * baseScale * nextZoom
    return {
      x: Math.min((width - viewport.width) / 2, Math.max(-(width - viewport.width) / 2, next.x)),
      y: Math.min((height - viewport.height) / 2, Math.max(-(height - viewport.height) / 2, next.y)),
    }
  }

  function changeZoom(value) {
    const nextZoom = Number(value)
    setZoom(nextZoom)
    setOffset((current) => clampOffset(current, nextZoom))
  }

  async function applyCrop() {
    const image = imageRef.current
    if (!image || !image.naturalWidth || !viewport.width) return
    setProcessing(true)
    setError('')
    try {
      const sourceX = Math.max(0, Math.min(image.naturalWidth, -left / (baseScale * zoom)))
      const sourceY = Math.max(0, Math.min(image.naturalHeight, -top / (baseScale * zoom)))
      const sourceWidth = Math.min(image.naturalWidth - sourceX, viewport.width / (baseScale * zoom))
      const sourceHeight = Math.min(image.naturalHeight - sourceY, viewport.height / (baseScale * zoom))
      const outputWidth = field === 'cover_image' ? 1600 : 1200
      const outputHeight = Math.round(outputWidth / ratio)
      const canvas = document.createElement('canvas')
      canvas.width = outputWidth
      canvas.height = outputHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Your browser could not prepare the cropped image.')
      context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, outputWidth, outputHeight)
      const outputType = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg'
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('The cropped image could not be encoded.')), outputType, .9)
      })
      const extension = outputType === 'image/png' ? 'png' : outputType === 'image/webp' ? 'webp' : 'jpg'
      onApply(new File([blob], `${file.name.replace(/\.[^.]+$/, '')}-crop.${extension}`, { type: outputType, lastModified: Date.now() }))
    } catch (cropError) {
      setError(cropError.message)
      setProcessing(false)
    }
  }

  function onPointerDown(event) {
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = { pointerX: event.clientX, pointerY: event.clientY, x: offset.x, y: offset.y }
  }

  function onPointerMove(event) {
    if (!dragStart.current) return
    setOffset(clampOffset({
      x: dragStart.current.x + event.clientX - dragStart.current.pointerX,
      y: dragStart.current.y + event.clientY - dragStart.current.pointerY,
    }))
  }

  return <div className="crop-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel() }}>
    <section className="crop-dialog" role="dialog" aria-modal="true" aria-labelledby="crop-title">
      <header><div><h2 id="crop-title">Crop {field === 'profile_image' ? 'profile photo' : 'cover photo'}</h2><p>Drag to reposition, then adjust the zoom.</p></div><button type="button" className="icon-link" onClick={onCancel} aria-label="Cancel cropping"><Icon name="close" size={18} /></button></header>
      <div ref={viewportRef} className={`crop-viewport${field === 'profile_image' ? ' crop-square' : ' crop-cover'}`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { dragStart.current = null }} onPointerCancel={() => { dragStart.current = null }}>
        <img ref={imageRef} alt="Image crop preview" draggable="false" onLoad={(event) => setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} style={{ width: renderWidth, height: renderHeight, left, top }} />
        {field === 'profile_image' && <div className="crop-circle-mask" aria-hidden="true" />}
      </div>
      <label className="crop-zoom">Zoom<input type="range" min="1" max="3" step=".01" value={zoom} onChange={(event) => changeZoom(event.target.value)} /><span>{zoom.toFixed(1)}×</span></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer><button type="button" className="button button-outline" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }) }}>Reset crop</button><span /><button type="button" className="button button-outline" disabled={processing} onClick={onCancel}>Cancel</button><button type="button" className="button button-dark" disabled={processing || !imageSize.width} onClick={applyCrop}>{processing ? 'Applying…' : 'Apply crop'}</button></footer>
    </section>
  </div>
}

function Icon({ name, size = 20 }) {
  const icons = {
    arrow: 'arrow-right',
    leftArrow: 'arrow-left',
    grid: 'grid',
    cards: 'person-vcard',
    personPlus: 'person-plus-fill',
    plus: 'plus-lg',
    qr: 'qr-code',
    chart: 'graph-up',
    settings: 'gear',
    logout: 'box-arrow-right',
    search: 'search',
    external: 'box-arrow-up-right',
    copy: 'copy',
    menu: 'list',
    close: 'x-lg',
    phone: 'telephone',
    sms: 'chat-text',
    share: 'share',
    download: 'download',
    email: 'envelope',
    whatsapp: 'whatsapp',
    location: 'geo-alt',
    nfc: 'broadcast',
    linkedin: 'linkedin',
    instagram: 'instagram',
    twitter: 'twitter-x',
    stars: 'stars',
    calendar: 'calendar3',
    link: 'link-45deg',
    facebook: 'facebook',
    tiktok: 'tiktok',
    youtube: 'youtube',
    github: 'github',
    telegram: 'telegram',
    discord: 'discord',
    slack: 'slack',
    skype: 'skype',
    signal: 'signal',
    messenger: 'messenger',
    wechat: 'wechat',
    line: 'line',
    behance: 'behance',
    dribbble: 'dribbble',
    wallet: 'wallet2',
    gamepad: 'controller',
    chevronDown: 'chevron-down',
    eye: 'eye',
    eyeOff: 'eye-slash',
  }
  return <i className={`bi bi-${icons[name] || icons.grid} app-icon`} style={{ fontSize: size }} aria-hidden="true" />
}

function CustomerPasswordField({ label, value, onChange, autoComplete, required = false }) {
  const [visible, setVisible] = useState(false)
  const action = visible ? 'Hide' : 'Show'

  return <label>{label}<span className="password-field password-field-icon">
    <input
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      autoComplete={autoComplete}
      required={required}
    />
    <button
      type="button"
      aria-label={`${action} password`}
      aria-pressed={visible}
      title={`${action} password`}
      onClick={() => setVisible((current) => !current)}
    >
      <Icon name={visible ? 'eyeOff' : 'eye'} size={16} />
    </button>
  </span></label>
}

function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    if (!message) return undefined
    const timeout = window.setTimeout(onClose, 3600)
    return () => window.clearTimeout(timeout)
  }, [message, onClose])
  if (!message) return null
  return <div className={`toast toast-${type}`} role="status">{message}<button onClick={onClose} aria-label="Dismiss notification"><Icon name="close" size={16} /></button></div>
}

function ConfigurationNotice() {
  return (
    <div className="configuration-notice">
      <div className="notice-icon">!</div>
      <div>
        <strong>Connect your Supabase project</strong>
        <p>Copy <code>.env.example</code> to <code>.env.local</code>, add your project URL and anon key, then run the SQL migration in <code>supabase/migrations/</code>. See the setup steps in the README.</p>
      </div>
    </div>
  )
}

function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const features = [
    ['01', 'Digital business cards', 'A polished profile that keeps every important detail in one place.', 'cards'],
    ['02', 'NFC tap-to-connect', 'Share your profile from a compatible NFC card with one simple tap.', 'nfc'],
    ['03', 'QR code sharing', 'A scannable link for print, events, and your everyday introduction.', 'qr'],
    ['04', 'Save contact', 'Let visitors download a vCard and add your details to their contacts.', 'personPlus'],
    ['05', 'Social media integration', 'Bring your professional links together in one easy-to-share profile.', 'share'],
    ['06', 'Customizable profiles', 'Make your profile feel like you with thoughtful colors and layouts.', 'settings'],
    ['07', 'Mobile-friendly design', 'A clear, responsive profile built for the phone in your visitor’s hand.', 'phone'],
    ['08', 'Contact analytics', 'Understand profile visits with privacy-conscious, first-party analytics.', 'chart'],
  ]
  return (
    <div className="site-shell">
      <header className={`site-nav${mobileMenuOpen ? ' site-nav-menu-open' : ''}`}>
        <Brand />
        <button className="mobile-nav-toggle" type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} aria-controls="site-primary-navigation" onClick={() => setMobileMenuOpen((open) => !open)}>
          <Icon name={mobileMenuOpen ? 'close' : 'menu'} size={19} />
        </button>
        <nav className="nav-links" id="site-primary-navigation" aria-label="Main navigation">
          <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it works</a>
          <a href="#contact" onClick={() => setMobileMenuOpen(false)}>Contact</a>
        </nav>
        <Link className="button button-outline nav-customer-login" to="/login">Customer login</Link>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> DIGITAL IDENTITY, REIMAGINED</div>
            <h1>Your identity.<br /><span>One tap away.</span></h1>
            <p className="hero-description">Create a smarter first impression with a digital business card that brings your contact details, social profiles, and professional story together.</p>
            <div className="hero-actions">
              <Link className="button button-yellow" to="/login">Get started <Icon name="arrow" size={17} /></Link>
              <a className="button button-outline hero-explore" href="#features">Explore features <Icon name="arrow" size={17} /></a>
            </div>
            <div className="hero-proof"><div className="proof-avatars"><span>J</span><span>M</span><span>A</span></div><span>Make every introduction count.</span></div>
          </div>
          <div className="hero-visual" aria-label="Digital profile card preview">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="floating-label floating-label-top"><span className="nfc-mark"><Icon name="nfc" size={17} /></span> Ready for one tap</div>
            <div className="profile-preview">
              <div className="preview-cover"><div className="cover-shape shape-a" /><div className="cover-shape shape-b" /><span className="preview-brand">ST<span>•</span></span></div>
              <div className="preview-avatar">AS</div>
              <div className="preview-content">
                <h3>Alex Santos</h3><p className="preview-role">Creative Director <span>·</span> Northstar Studio</p>
                <p className="preview-bio">Building brands and experiences that bring people together.</p>
                <div className="preview-contact"><span><Icon name="phone" size={15} /> Call</span><span><Icon name="email" size={15} /> Email</span><span><Icon name="share" size={15} /> Share</span></div>
                <div className="preview-socials"><i><Icon name="linkedin" size={13} /></i><i><Icon name="instagram" size={13} /></i><i><Icon name="twitter" size={13} /></i><i><Icon name="external" size={12} /></i></div>
              </div>
            </div>
            <div className="floating-label floating-label-bottom"><span className="mini-qr"><Icon name="qr" size={17} /></span> A better connection starts here</div>
            <span className="hero-spark spark-one"><Icon name="stars" size={16} /></span><span className="hero-spark spark-two"><Icon name="stars" size={12} /></span>
          </div>
        </section>
        <section className="trust-strip"><span>ONE PROFILE, EVERYWHERE</span><div className="trust-line" /><span>MADE FOR REAL-WORLD CONNECTIONS</span><div className="trust-line" /><strong>SynTap<span>.</span></strong></section>
        <section className="feature-section section-wrap" id="features">
          <div className="section-heading"><div><span className="section-kicker">A BETTER WAY TO CONNECT</span><h2>Make every connection<br />feel effortless.</h2></div><p>Everything you need to share a thoughtful, memorable introduction — all from one simple link.</p></div>
          <div className="feature-grid">{features.map(([number, title, body, icon]) => <article className="feature-card" key={title}><span className="feature-number">{number}</span><div className="feature-icon"><Icon name={icon} size={19} /></div><h3>{title}</h3><p>{body}</p><span className="feature-arrow"><Icon name="external" size={13} /></span></article>)}</div>
        </section>
        <section className="how-section" id="how-it-works"><div className="section-wrap how-inner">
          <div className="how-heading"><span className="section-kicker">SIMPLE BY DESIGN</span><h2>From hello to<br />in touch.</h2><p>One thoughtfully designed profile. Every way to share it.</p></div>
          <div className="steps">{[['01', 'Create a profile', 'Your SynTap administrator brings your details and links together.'], ['02', 'Make it yours', 'Choose a look that feels like you and preview it before it goes live.'], ['03', 'Share it anywhere', 'Publish your card, then share it with a QR code, NFC card, or link.']].map(([number, title, body]) => <div className="step" key={number}><span className="step-number">{number}</span><div><h3>{title}</h3><p>{body}</p></div><span className="step-arrow"><Icon name="external" size={14} /></span></div>)}</div>
        </div></section>
        <section className="cta-section section-wrap" id="contact"><div className="cta-card"><div className="cta-glow" /><div><span className="section-kicker">YOUR NEXT INTRODUCTION</span><h2>Bring your identity<br />closer to everyone.</h2><p>Designed for the moments that turn an introduction into a connection.</p></div><Link to="/login" className="button button-yellow">Get started <Icon name="arrow" size={17} /></Link><img className="cta-mark" src={syntapLogo} alt="" /></div></section>
      </main>
      <footer className="site-footer"><div className="footer-main"><Brand /><p>Your identity, thoughtfully brought together. One tap away.</p><div className="footer-links"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div></div><div className="footer-bottom"><span>© {CURRENT_YEAR} SynTap</span><span>Made for meaningful connections.</span></div><div className="footer-admin-link"><Link to="/admin/login">Admin login</Link></div></footer>
    </div>
  )
}

function LoginPage() {
  const { session, isAdmin, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!authLoading && session) navigate(roleLandingPath(isAdmin), { replace: true })
  }, [authLoading, session, isAdmin, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const client = requireSupabase()
      setRememberSession(remember)
      const { error: loginError } = await client.auth.signInWithPassword({ email: email.trim(), password })
      if (loginError) throw loginError
      const destination = await getRoleLandingPath(client)
      if (destination !== '/admin/dashboard') {
        await client.auth.signOut()
        throw new Error('This account is not authorized to access SynTap administration.')
      }
      navigate(destination, { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="auth-page"><div className="auth-side"><Link to="/" className="auth-back"><Icon name="arrow" size={14} /> Back to SynTap</Link><div className="auth-brand"><Brand /><div className="auth-art"><div className="auth-art-card"><span className="auth-art-logo">S<span>•</span></span><div className="auth-art-lines"><i /><i /><i /></div><div className="auth-art-circle" /></div><span className="auth-art-spark"><Icon name="stars" size={17} /></span></div><p className="auth-quote">“A thoughtful introduction<br />can take you anywhere.”</p><span className="auth-side-caption">YOUR IDENTITY. ONE TAP AWAY.</span></div></div>
    <main className="auth-main"><div className="auth-form-wrap"><span className="section-kicker">SYNТAP ADMINISTRATION</span><h1>Welcome back.</h1><p className="auth-subtitle">Sign in to manage your digital cards and profiles.</p>
      {!isSupabaseConfigured && <ConfigurationNotice />}
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} className="auth-form">
        <label>Email address<input type="email" autoComplete="username" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<span className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></span></label>
        <label className="remember-row"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> <span>Remember me</span></label>
        <button className="button button-yellow auth-submit" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? 'Signing in…' : 'Sign in'} <Icon name="arrow" size={17} /></button>
      </form>
      <p className="auth-security">Access is restricted to authorized SynTap administrators.</p>
    </div></main></div>
}

function CustomerLoginPage() {
  const { session, isAdmin, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!authLoading && session) navigate(roleLandingPath(isAdmin), { replace: true })
  }, [authLoading, session, isAdmin, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      setRememberSession(true)
      const client = requireSupabase()
      const { error: loginError } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (loginError) throw loginError
      navigate(await getRoleLandingPath(client), { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="auth-page"><div className="auth-side"><Link to="/" className="auth-back"><Icon name="leftArrow" size={14} /> Back to SynTap</Link><div className="auth-brand"><Brand /><p className="auth-quote">Manage your card.<br />Keep every connection close.</p></div></div><main className="auth-main"><div className="auth-form-wrap"><span className="section-kicker">CUSTOMER ACCOUNT</span><h1>Welcome back.</h1><p className="auth-subtitle">Sign in to manage your SynTap cards.</p>{error && <div className="form-error" role="alert">{error}</div>}<form className="auth-form" onSubmit={handleSubmit}><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><CustomerPasswordField label="Password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /><button className="button button-yellow auth-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <Icon name="arrow" size={17} /></button></form><p className="auth-security">New customer? <Link to="/register">Register during card activation</Link>.</p></div></main></div>
}

function CustomerRegistrationPage() {
  return <div className="auth-page"><div className="auth-side"><Link to="/" className="auth-back"><Icon name="leftArrow" size={14} /> Back to SynTap</Link><div className="auth-brand"><Brand /><p className="auth-quote">Claim your card.<br />Make it yours.</p></div></div><main className="auth-main"><div className="auth-form-wrap"><span className="section-kicker">CUSTOMER ACCOUNT</span><h1>Activate your card to register.</h1><p className="auth-subtitle">Customer accounts are created during card activation, so your new account is linked securely to the card you received. Use the activation link printed with your card, then return here to sign in.</p><Link className="button button-yellow" to="/login">Go to customer login <Icon name="arrow" size={16} /></Link></div></main></div>
}

function CardActivationPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { session, isAdmin, loading: authLoading } = useAuth()
  const [card, setCard] = useState(null)
  const [mode, setMode] = useState('signup')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [activationCode, setActivationCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    requireSupabase().rpc('activation_card_preview', { profile_slug: slug }).then(({ data, error: previewError }) => {
      if (!active) return
      if (previewError) setError(previewError.message)
      else if (!data?.length) setError('This card could not be found.')
      else setCard(data[0])
    })
    return () => { active = false }
  }, [navigate, slug])

  useEffect(() => {
    if (!authLoading && session && !isAdmin && card?.inventory_status === 'active' && card.is_owner) {
      navigate(`/my-card/${encodeURIComponent(card.slug)}/edit`, { replace: true })
    }
  }, [authLoading, session, isAdmin, card, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      const normalizedActivationCode = normalizeActivationCode(activationCode)
      if (!normalizedActivationCode) throw new Error('Enter the activation code printed with your card.')
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(normalizedActivationCode)) {
        throw new Error('Enter the complete eight-character activation code using the letters and numbers shown on your card.')
      }
      if (authLoading) throw new Error('Please wait while SynTap checks your account permissions.')
      if (session && isAdmin) throw new Error('Sign out of the administrator account before activating a customer card.')
      const client = requireSupabase()
      setRememberSession(true)
      let authSession = session

      if (!authSession) {
        if (mode === 'signup') {
          if (!fullName.trim()) throw new Error('Enter your full name.')
          if (password.length < 8) throw new Error('Use a password with at least 8 characters.')
          if (password !== confirmPassword) throw new Error('Passwords do not match.')
          const { data, error: signUpError } = await client.auth.signUp({
            email: email.trim(),
            password,
            options: { data: { full_name: fullName.trim() } },
          })
          if (signUpError) throw signUpError
          if (!data.session) {
            if (data.user?.identities?.length === 0) {
              throw new Error('An account with this email already exists. Choose “I already have an account” to sign in and claim your card.')
            }
            throw new Error('Your account was created, but Supabase did not return a session. Email confirmation must be disabled in the Supabase Auth project settings; after changing it, choose “I already have an account” to finish activation without registering again.')
          }
          authSession = data.session
        } else {
          const { data, error: signInError } = await client.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
          if (signInError) throw signInError
          authSession = data.session
        }
      }

      const { data: claimData, error: claimError } = await client.rpc('claim_self_service_card', {
        profile_slug: slug,
        activation_code: formatActivationCode(normalizedActivationCode),
      })
      if (claimError) throw claimError
      const claimResult = claimData?.[0]
      if (claimResult?.error_code) {
        const messages = {
          card_not_found: 'This card could not be found.',
          card_unavailable: 'This card is suspended or no longer available for activation.',
          card_already_claimed: 'This card has already been claimed.',
          code_invalid: 'The activation code is invalid.',
          code_expired: 'This activation code has expired.',
          code_already_used: 'This activation code has already been used.',
          code_revoked: 'This activation code has been replaced and is no longer valid.',
          rate_limited: 'Too many incorrect attempts. Please wait 15 minutes before trying again.',
        }
        throw new Error(messages[claimResult.error_code] || 'Card activation failed.')
      }
      if (!claimResult?.card_id || !claimResult?.public_slug) {
        throw new Error('The card was activated, but its owner record was not returned. Please sign in to continue.')
      }
      const editorPath = `/my-card/${encodeURIComponent(claimResult.public_slug)}/edit`
      if (mode === 'signup') {
        setSuccess('Your SynTap account has been created successfully!')
        window.setTimeout(() => navigate(editorPath, { replace: true }), 700)
      } else {
        navigate(editorPath, { replace: true })
      }
    } catch (activationError) {
      const message = activationError?.message || 'Activation could not be completed.'
      if (/email rate limit exceeded|over_email_send_rate_limit/i.test(message)) {
        setError('Supabase tried to send an authentication email but hit its email rate limit. For password-only activation, disable “Confirm email” in the hosted Supabase project under Authentication → Providers → Email. Do not keep retrying. After changing the setting, choose “I already have an account” if signup created your account; otherwise try “New account” again.')
      } else if (/already registered|already exists|user already registered/i.test(message)) {
        setError('An account with this email already exists. Choose “I already have an account” to sign in and claim your card.')
      } else if (/invalid email|email address is invalid/i.test(message)) {
        setError('Enter a valid email address.')
      } else if (/password.*(weak|short)|weak password/i.test(message)) {
        setError('Choose a stronger password with at least 8 characters.')
      } else {
        setError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  if (!card) return <div className="auth-page"><main className="auth-main">{error ? <div className="auth-form-wrap"><div className="form-error" role="alert">{error}</div><Link className="button button-outline" to="/">Return home</Link></div> : <div className="full-loader"><span className="spinner" />Checking this card…</div>}</main></div>
  if (['suspended', 'retired'].includes(card.inventory_status)) {
    return <div className="auth-page"><main className="auth-main"><div className="auth-form-wrap"><span className="section-kicker">CARD STATUS</span><h1>{card.inventory_status === 'suspended' ? 'This card is temporarily unavailable.' : 'This card is no longer available.'}</h1><p className="auth-subtitle">Please contact SynTap support for help with this card.</p></div></main></div>
  }
  if (!['unclaimed', 'pending_activation'].includes(card.inventory_status)) {
    return <div className="auth-page"><main className="auth-main"><div className="auth-form-wrap"><span className="section-kicker">CARD STATUS</span><h1>This card has already been claimed.</h1><p className="auth-subtitle">If this is your card, sign in to your customer account to manage it.</p><Link className="button button-yellow" to={card.is_owner ? `/my-card/${encodeURIComponent(card.slug)}/edit` : '/login'}>{card.is_owner ? 'Edit my card' : 'Customer sign in'} <Icon name="arrow" size={16} /></Link></div></main></div>
  }

  return <div className="auth-page">
    <div className="auth-side"><Link to="/" className="auth-back"><Icon name="leftArrow" size={14} /> Back to SynTap</Link><div className="auth-brand"><Brand /><div className="auth-art"><div className="auth-art-card"><span className="auth-art-logo">S<span>•</span></span><div className="auth-art-lines"><i /><i /><i /></div><div className="auth-art-circle" /></div></div><p className="auth-quote">Your card is ready.<br />Make it yours.</p><span className="auth-side-caption">SELF-SERVICE ACTIVATION</span></div></div>
    <main className="auth-main"><div className="auth-form-wrap">
      <span className="section-kicker">ACTIVATE YOUR CARD</span><h1>Welcome to SynTap.</h1><p className="auth-subtitle">Your SynTap card is ready! Create your account to activate and personalize your digital business card.</p>
      <div className="publish-card"><strong>{card.display_name || `Card ${card.card_identifier || card.slug}`}</strong><p>Card ID: {card.card_identifier || card.slug}</p><p>Permanent link: {publicCardPath(slug)}</p></div>
      <div className="filter-controls" style={{ margin: '16px 0' }}><button type="button" className={`button ${mode === 'signup' ? 'button-dark' : 'button-outline'}`} onClick={() => setMode('signup')}>New account</button><button type="button" className={`button ${mode === 'login' ? 'button-dark' : 'button-outline'}`} onClick={() => setMode('login')}>I already have an account</button></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {success && <div className="form-success" role="status">{success}</div>}
      <form onSubmit={handleSubmit} className="auth-form">
        {mode === 'signup' && <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required /></label>}
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
        <CustomerPasswordField label="Password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required />
        {mode === 'signup' && <CustomerPasswordField label="Confirm password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" required />}
        <label>Card activation code<input
          type="text"
          inputMode="text"
          value={formatActivationCode(activationCode)}
          onChange={(event) => setActivationCode(
            event.target.value
              .toUpperCase()
              .replace(/[^A-Z0-9-]/g, '')
              .replace(/-/g, '')
              .slice(0, 8),
          )}
          autoComplete="one-time-code"
          placeholder="ABCD-7K9M"
          maxLength="9"
          required
        /></label>
        <button className="button button-yellow auth-submit" type="submit" disabled={busy || authLoading || Boolean(success)}>{success ? 'Opening your card…' : busy ? 'Activating…' : 'Activate My Card'} <Icon name="arrow" size={17} /></button>
      </form>
    </div></main>
  </div>
}

function CustomerProtectedRoute({ children }) {
  const { session, isAdmin, loading } = useAuth()
  if (loading) return <div className="full-loader"><span className="spinner" />Checking your account…</div>
  if (!session) return <Navigate to="/login" replace />
  if (isAdmin) return <Navigate to="/admin/dashboard" replace />
  return children
}

function CustomerLayout({ children }) {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  async function signOut() {
    const { error: signOutError } = await requireSupabase().auth.signOut()
    if (signOutError) window.alert(`Could not sign out: ${signOutError.message}`)
    else navigate('/login', { replace: true })
  }
  return <div className="admin-shell customer-shell">
    <aside className={`admin-sidebar${menuOpen ? ' sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand /><button className="mobile-close" type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu"><Icon name="close" /></button></div>
      <span className="sidebar-caption">MY ACCOUNT</span>
      <nav className="sidebar-nav">
        <NavLink to="/my-card" end onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}><Icon name="cards" /><span>My cards</span></NavLink>
        <NavLink to="/account/settings" onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}><Icon name="settings" /><span>Account settings</span></NavLink>
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-account"><div className="account-avatar">{session?.user?.email?.slice(0, 1).toUpperCase() || 'C'}</div><div className="account-meta"><strong>Card owner</strong><span>{session?.user?.email}</span></div></div>
        <button className="sidebar-logout" type="button" onClick={signOut}><Icon name="logout" /> Sign out</button>
      </div>
    </aside>
    <button className="sidebar-scrim" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />
    <div className="admin-main">
      <header className="admin-topbar"><button className="menu-button" type="button" onClick={() => setMenuOpen(true)} aria-label="Open account menu"><Icon name="menu" /></button><div className="breadcrumb"><span>My SynTap</span><span>/</span><strong>Customer account</strong></div><div className="topbar-right"><span className="secure-status"><i /> Secure account</span><div className="topbar-avatar">{session?.user?.email?.slice(0, 1).toUpperCase() || 'C'}</div></div></header>
      <main className="admin-content">{children}</main>
    </div>
  </div>
}

function CustomerDashboardPage() {
  const { session } = useAuth()
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    requireSupabase().from('digital_cards')
      .select('*')
      .eq('owner_account_id', session.user.id)
      .eq('management_type', 'self-service')
      .order('claimed_at', { ascending: false })
      .then(({ data, error: fetchError }) => {
        if (fetchError) setError(fetchError.message)
        else setCards(data || [])
        setLoading(false)
      })
  }, [session])

  return <><PageTitle title="My digital cards" subtitle="Manage, preview, and publish the cards you own." />
    {error && <div className="form-error">{error}</div>}
    {loading ? <div className="empty-small"><span className="spinner" />Loading your cards…</div> : cards.length ? <div className="dashboard-grid">{cards.map((card) => <CustomerCardPanel key={card.id} card={card} />)}</div> : <EmptyState icon="cards" title="No cards claimed yet" body="Scan or enter the activation link for a card you received." />}
  </>
}

function CustomerCardEditRedirect() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    requireSupabase().from('digital_cards')
      .select('id, slug')
      .eq('owner_account_id', session.user.id)
      .eq('management_type', 'self-service')
      .order('claimed_at', { ascending: false })
      .limit(2)
      .then(({ data, error: fetchError }) => {
        if (!active) return
        if (fetchError) {
          setError(`Could not find your card: ${fetchError.message}`)
          return
        }
        if (data?.length === 1) navigate(`/my-card/${encodeURIComponent(data[0].slug)}/edit`, { replace: true })
        else navigate('/my-card', { replace: true })
      })
      .catch((fetchError) => {
        if (active) setError(`Could not find your card: ${fetchError.message}`)
      })
    return () => { active = false }
  }, [session.user.id, navigate])

  if (error) return <div className="form-error" role="alert">{error}</div>
  return <div className="full-loader"><span className="spinner" />Opening your card editor…</div>
}

function CustomerCardEditorRoute() {
  const { id: cardReference } = useParams()
  const { session } = useAuth()
  const [cardId, setCardId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function resolveOwnedCard() {
      try {
        const client = requireSupabase()
        let { data, error: lookupError } = await client.from('digital_cards')
          .select('id')
          .eq('slug', cardReference)
          .eq('owner_account_id', session.user.id)
          .eq('management_type', 'self-service')
          .maybeSingle()
        if (lookupError) throw lookupError
        if (!data && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cardReference)) {
          const idLookup = await client.from('digital_cards')
            .select('id')
            .eq('id', cardReference)
            .eq('owner_account_id', session.user.id)
            .eq('management_type', 'self-service')
            .maybeSingle()
          data = idLookup.data
          lookupError = idLookup.error
          if (lookupError) throw lookupError
        }
        if (!active) return
        if (!data) {
          setError('This card was not found or you do not have permission to edit it.')
          return
        }
        setCardId(data.id)
      } catch (lookupError) {
        if (active) setError(`Could not verify card ownership: ${lookupError.message}`)
      }
    }
    void resolveOwnedCard()
    return () => { active = false }
  }, [cardReference, session.user.id])

  if (error) return <div className="form-error" role="alert">{error}</div>
  if (!cardId) return <div className="full-loader"><span className="spinner" />Verifying card ownership…</div>
  return <CardEditorPage editing customerMode cardId={cardId} />
}

function CustomerCardPanel({ card }) {
  const [qrUrl, setQrUrl] = useState('')
  const [error, setError] = useState('')
  async function createQr() {
    try {
      const { default: QRCode } = await import('qrcode')
      const generatedUrl = await QRCode.toDataURL(publicCardUrl(card.slug), { width: 360, margin: 2 })
      setQrUrl(generatedUrl)
      setError('')
      return generatedUrl
    } catch (qrError) {
      setError(`Could not create QR code: ${qrError.message}`)
      return ''
    }
  }
  async function downloadQr() {
    const url = qrUrl || await createQr()
    if (!url) return
    const link = document.createElement('a')
    link.href = url
    link.download = `${card.slug}-qr.png`
    link.click()
  }
  return <section className="panel customer-card-panel" style={{ padding: 18 }}>
    <div className="customer-card-identity">
      {card.profile_image ? <MediaImage className="customer-card-photo" path={card.profile_image} alt="" /> : <span className="customer-card-photo-fallback">{cardDisplayName(card).slice(0, 1)}</span>}
      <div><h2>{cardDisplayName(card)}</h2><span className={`status-badge status-${card.status === 'published' ? 'published' : 'draft'}`}>{card.status === 'published' ? 'Published' : 'Draft'}</span><span className="status-badge status-draft">{card.inventory_status?.replace('_', ' ')}</span></div>
    </div>
    <p className="form-hint">Permanent link: {publicCardPath(card.slug)}</p>
    <div className="row-actions" style={{ marginTop: 16 }}>
      <Link className="button button-yellow" to={`/my-card/${encodeURIComponent(card.slug)}/edit`}>Edit My Card</Link>
      <Link className="button button-outline" to={`/my-card/${encodeURIComponent(card.slug)}/edit`}>Preview Card</Link>
      {card.status === 'published' && card.inventory_status === 'active' && <Link className="button button-outline" target="_blank" rel="noreferrer" to={publicCardPath(card.slug)}>View Public Profile</Link>}
      <button type="button" className="button button-outline" onClick={async () => {
        try { await copyText(publicCardUrl(card.slug)) } catch (copyError) { setError(copyError.message) }
      }}>Copy URL</button>
      <button type="button" className="button button-outline" onClick={downloadQr}>Download QR</button>
    </div>
    {qrUrl && <div className="customer-qr-preview"><img src={qrUrl} alt={`QR code for ${cardDisplayName(card)}`} /></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>
}

function CustomerSettingsPage() {
  const { session } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function changePassword(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    const { error: updateError } = await requireSupabase().auth.updateUser({ password })
    if (updateError) setError(updateError.message)
    else {
      setPassword('')
      setConfirmPassword('')
      setMessage('Your password has been updated.')
    }
    setBusy(false)
  }
  return <><PageTitle title="Account settings" subtitle="Manage your customer account details and password." />
    <section className="panel settings-panel">
      <div className="settings-section"><div><h2>Email address</h2><p>Your sign-in address for SynTap.</p></div><span className="settings-domain">{session?.user?.email}</span></div>
      <form className="settings-section customer-password-form" onSubmit={changePassword}><div><h2>Change password</h2><p>Choose a password with at least eight characters.</p></div><div className="customer-password-fields"><label>New password<input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><label>Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label><button className="button button-yellow" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button></div></form>
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
    </section>
  </>
}

function ProtectedRoute({ children }) {
  const { session, isAdmin, loading } = useAuth()
  if (loading) return <div className="full-loader"><span className="spinner" />Checking administrator access…</div>
  if (!session) return <Navigate to="/admin/login" replace />
  if (!isAdmin) return <Navigate to="/my-card" replace />
  return children
}

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: 'grid' },
  { to: '/admin/cards', label: 'Card inventory', icon: 'cards' },
  { to: '/admin/cards/new', label: 'Create new card', icon: 'plus' },
  { to: '/admin/qr-codes', label: 'QR codes', icon: 'qr' },
  { to: '/admin/analytics', label: 'Analytics', icon: 'chart' },
  { to: '/admin/settings', label: 'Settings', icon: 'settings' },
]

function AdminLayout({ children }) {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  async function signOut() {
    const { error } = await requireSupabase().auth.signOut()
    if (error) window.alert(`Could not sign out: ${error.message}`)
    else navigate('/admin/login')
  }
  return <div className="admin-shell">
    <aside className={`admin-sidebar${menuOpen ? ' sidebar-open' : ''}`}><div className="sidebar-brand"><Brand /><button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><Icon name="close" /></button></div>
      <span className="sidebar-caption">WORKSPACE</span><nav className="sidebar-nav">{ADMIN_NAV.map((item) => <NavLink key={item.to} to={item.to} end={item.to === '/admin/cards'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar-link${isActive || (item.to === '/admin/cards' && window.location.pathname.includes('/admin/cards/') && !window.location.pathname.endsWith('/new')) ? ' active' : ''}`}><Icon name={item.icon} size={19} /><span>{item.label}</span>{item.label === 'Create new card' && <span className="sidebar-plus">+</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-account"><div className="account-avatar">{session?.user?.email?.slice(0, 1).toUpperCase() || 'A'}</div><div className="account-meta"><strong>Administrator</strong><span>{session?.user?.email}</span></div></div><button className="sidebar-logout" onClick={signOut}><Icon name="logout" size={18} /> Sign out</button></div>
    </aside><button className="sidebar-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />
    <div className="admin-main"><header className="admin-topbar"><button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu" /></button><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{ADMIN_NAV.find((item) => item.to === window.location.pathname)?.label || (window.location.pathname.includes('/edit') ? 'Edit card' : 'Card details')}</strong></div><div className="topbar-right"><span className="secure-status"><i /> Secure workspace</span><div className="topbar-avatar">{session?.user?.email?.slice(0, 1).toUpperCase() || 'A'}</div></div></header><div className="admin-content">{children}</div></div>
  </div>
}

function PageTitle({ kicker = 'WORKSPACE', title, subtitle, action }) {
  return <div className="page-title"><div><span className="section-kicker">{kicker}</span><h1>{title}</h1><p>{subtitle}</p></div>{action && <div className="page-title-action">{action}</div>}</div>
}

function useCards() {
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  async function refresh() {
    setLoading(true)
    const { data, error: fetchError } = await requireSupabase().from('digital_cards').select('*').order('updated_at', { ascending: false })
    if (fetchError) setError(fetchError.message)
    else {
      setCards(data || [])
      setError('')
    }
    setLoading(false)
  }
  useEffect(() => {
    let active = true
    requireSupabase().from('digital_cards').select('*').order('updated_at', { ascending: false }).then(({ data, error: fetchError }) => {
      if (!active) return
      if (fetchError) setError(fetchError.message)
      else {
        setCards(data || [])
        setError('')
      }
      setLoading(false)
    })
    return () => { active = false }
  }, [])
  return { cards, loading, error, refresh }
}

function DashboardPage() {
  const { cards, loading, error } = useCards()
  const [events, setEvents] = useState([])
  const [eventsError, setEventsError] = useState('')
  useEffect(() => {
    requireSupabase().rpc('admin_analytics', { days_back: 36500 }).then(({ data, error: queryError }) => {
      if (queryError) setEventsError(queryError.message)
      else setEvents(data || [])
    })
  }, [])
  const published = cards.filter((card) => card.status === 'published')
  const recent = cards.slice(0, 5)
  const viewsByCard = new Map()
  events.forEach((event) => viewsByCard.set(event.card_id, (viewsByCard.get(event.card_id) || 0) + Number(event.view_count)))
  const totalViews = events.reduce((total, event) => total + Number(event.view_count), 0)
  const stats = [
    ['Total digital cards', cards.length, 'cards', 'cards'],
    ['Published cards', published.length, 'live profiles', 'qr'],
    ['Draft cards', cards.length - published.length, 'in progress', 'grid'],
    ['Profile views', totalViews, 'recorded visits', 'chart'],
  ]
  return <><PageTitle title="Overview" subtitle="A clear view of your digital identity workspace." action={<Link className="button button-yellow" to="/admin/cards/new"><Icon name="plus" size={18} /> Create a card</Link>} />
    {(error || eventsError) && <div className="form-error">{error || eventsError}</div>}
    <div className="stat-grid">{stats.map(([label, value, hint, icon]) => <div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon name={icon} size={18} /></span></div><strong>{loading ? '—' : value}</strong><small>{hint}</small></div>)}</div>
    <div className="dashboard-grid"><section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent digital cards</h2><p>Your latest profile updates</p></div><Link to="/admin/cards">View all <Icon name="arrow" size={15} /></Link></div>
      {loading ? <div className="empty-small"><span className="spinner" />Loading cards…</div> : recent.length ? <div className="table-wrap"><table><thead><tr><th>PROFILE</th><th>STATUS</th><th>VIEWS</th><th>UPDATED</th><th /></tr></thead><tbody>{recent.map((card) => <tr key={card.id}><td><div className="table-person">{card.profile_image ? <MediaImage path={card.profile_image} alt="" /> : <span className="table-initial">{card.full_name?.slice(0, 1) || '?'}</span>}<span><strong>{card.full_name}</strong><small>{card.job_title || card.company || `/${card.slug}`}</small></span></div></td><td><StatusBadge status={card.status} /></td><td>{viewsByCard.get(card.id) || 0}</td><td>{formatDate(card.updated_at)}</td><td><Link className="icon-link" to={`/admin/cards/${card.id}/edit`} aria-label={`Edit ${card.full_name}`}><Icon name="arrow" size={16} /></Link></td></tr>)}</tbody></table></div> : <EmptyState icon="cards" title="Your workspace is ready" body="Create your first digital card to get started." action={<Link className="button button-yellow" to="/admin/cards/new">Create a card <Icon name="arrow" size={16} /></Link>} />}
    </section>    <section className="panel activity-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Keep things moving</p></div></div><div className="quick-actions"><Link to="/admin/cards/new"><span className="quick-icon"><Icon name="plus" /></span><span><strong>Create a digital card</strong><small>Add a new profile to your workspace</small></span><Icon name="arrow" size={16} /></Link><Link to="/admin/qr-codes"><span className="quick-icon"><Icon name="qr" /></span><span><strong>Browse QR codes</strong><small>Get share-ready codes for live cards</small></span><Icon name="arrow" size={16} /></Link><Link to="/admin/analytics"><span className="quick-icon"><Icon name="chart" /></span><span><strong>View analytics</strong><small>See how published profiles perform</small></span><Icon name="arrow" size={16} /></Link></div><div className="activity-note"><span className="activity-note-icon"><Icon name="stars" size={17} /></span><span><strong>{published.length ? `${published.length} profile${published.length === 1 ? '' : 's'} live` : 'Ready when you are'}</strong><small>{published.length ? 'Your published cards are ready to share.' : 'Publish a card to give it a public home.'}</small></span></div></section></div>
  </>
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
}

function StatusBadge({ status }) {
  return <span className={`status-badge status-${status}`}>{status === 'published' ? 'Published' : 'Draft'}</span>
}

function EmptyState({ icon = 'grid', title, body, action }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name={icon} size={25} /></div><h3>{title}</h3><p>{body}</p>{action}</div>
}

async function copyText(text) {
  if (!navigator.clipboard) throw new Error('Clipboard access is unavailable in this browser.')
  await navigator.clipboard.writeText(text)
}

const ACTIVATION_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateActivationCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => ACTIVATION_ALPHABET[byte & 31]).join('')
}

function formatActivationCode(code) {
  const normalized = normalizeActivationCode(code).replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return normalized.length > 4 ? `${normalized.slice(0, 4)}-${normalized.slice(4)}` : normalized
}

function normalizeActivationCode(code) {
  return String(code || '').trim().toUpperCase().replace(/-/g, '')
}

function CardsPage() {
  const { cards, loading, error, refresh } = useCards()
  const { session } = useAuth()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('updated_at')
  const [toast, setToast] = useState('')
  const [viewCounts, setViewCounts] = useState({})
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false)
  const [inventoryName, setInventoryName] = useState('')
  const [inventoryIdentifier, setInventoryIdentifier] = useState('')
  const [inventoryBusy, setInventoryBusy] = useState(false)
  const [inventoryError, setInventoryError] = useState('')
  const [activationResult, setActivationResult] = useState(null)
  const [activationStatuses, setActivationStatuses] = useState({})
  useEffect(() => {
    requireSupabase().rpc('admin_analytics', { days_back: 36500 }).then(({ data, error: countError }) => {
      if (countError) console.error('Could not load profile view counts:', countError.message)
      else setViewCounts((data || []).reduce((counts, event) => {
        counts[event.card_id] = (counts[event.card_id] || 0) + Number(event.view_count)
        return counts
      }, {}))
    })
  }, [])
  async function refreshActivationStatuses() {
    try {
      const { data, error: statusError } = await requireSupabase().rpc('admin_card_activation_status')
      if (statusError) throw statusError
      setActivationStatuses((data || []).reduce((result, item) => {
        result[item.card_id] = item.code_status
        return result
      }, {}))
    } catch (statusError) {
      setInventoryError(`Could not load activation code statuses: ${statusError.message || 'Unknown error'}`)
    }
  }
  useEffect(() => {
    let active = true
    requireSupabase().rpc('admin_card_activation_status').then(({ data, error: statusError }) => {
      if (!active) return
      if (statusError) {
        setInventoryError(`Could not load activation code statuses: ${statusError.message}`)
        return
      }
      setActivationStatuses((data || []).reduce((result, item) => {
        result[item.card_id] = item.code_status
        return result
      }, {}))
    }).catch((statusError) => {
      if (active) setInventoryError(`Could not load activation code statuses: ${statusError.message || 'Unknown error'}`)
    })
    return () => { active = false }
  }, [])
  function openCreateInventoryDialog() {
    const randomNumber = new Uint16Array(1)
    crypto.getRandomValues(randomNumber)
    setInventoryName(`Default Card ${100 + (randomNumber[0] % 9900)}`)
    setInventoryIdentifier(`ST-${generateActivationCode().slice(0, 6)}`)
    setInventoryError('')
    setInventoryDialogOpen(true)
  }
  async function createSelfServiceCard() {
    const permanentSlug = fieldSlug(inventoryName)
    if (!inventoryName.trim() || !permanentSlug || !inventoryIdentifier.trim()) {
      setInventoryError('Enter a card display name and physical card identifier.')
      return
    }
    if (RESERVED_PUBLIC_SLUGS.has(permanentSlug)) {
      setInventoryError('This name creates a reserved public URL. Choose a different card name.')
      return
    }
    setInventoryBusy(true)
    setInventoryError('')
    try {
      let code = ''
      let created = null
      let createError = null
      for (let attempt = 0; attempt < 3; attempt += 1) {
        code = generateActivationCode()
        const result = await requireSupabase().rpc('create_self_service_card', {
          profile_slug: permanentSlug,
          identifier: inventoryIdentifier.trim(),
          activation_code: code,
          display_name: inventoryName.trim(),
        })
        createError = result.error
        if (!createError) {
          created = result.data?.[0]
          break
        }
        if (!/collision/i.test(createError.message)) throw createError
      }
      if (createError) throw createError
      if (!created?.public_url) throw new Error('The card was created, but its permanent URL was not returned.')
      setActivationResult({
        slug: created.public_url,
        identifier: inventoryIdentifier.trim(),
        name: inventoryName.trim(),
        code: formatActivationCode(code),
      })
      setInventoryName('')
      setInventoryIdentifier('')
      setInventoryDialogOpen(false)
      setToast('Unclaimed self-service card created.')
      refresh()
      refreshActivationStatuses()
    } catch (createError) {
      setInventoryError(createError.message || 'Could not create an unclaimed card.')
    } finally {
      setInventoryBusy(false)
    }
  }
  async function reissueActivationCode(card) {
    if (!window.confirm(`Revoke the existing unused code and generate a replacement for ${card.full_name}?`)) return
    setInventoryBusy(true)
    setInventoryError('')
    try {
      let code = ''
      let issueError = null
      for (let attempt = 0; attempt < 3; attempt += 1) {
        code = generateActivationCode()
        const result = await requireSupabase().rpc('admin_reissue_activation_code', {
          target_card_id: card.id,
          activation_code: code,
        })
        issueError = result.error
        if (!issueError) break
        if (!/collision/i.test(issueError.message)) throw issueError
      }
      if (issueError) throw issueError
      setActivationResult({ slug: card.slug, identifier: card.card_identifier, name: card.full_name, code: formatActivationCode(code) })
      setToast('Replacement activation code generated.')
      refreshActivationStatuses()
    } catch (issueError) {
      setInventoryError(issueError.message || 'Could not reissue activation code.')
    } finally {
      setInventoryBusy(false)
    }
  }
  async function setInventoryStatus(card, nextStatus) {
    const { error: statusError } = await requireSupabase().rpc('admin_set_card_inventory_status', {
      target_card_id: card.id,
      next_status: nextStatus,
    })
    if (statusError) window.alert(statusError.message)
    else {
      setToast(`Card marked ${nextStatus}.`)
      refresh()
    }
  }
  const filtered = cards.filter((card) => {
    const text = `${cardDisplayName(card)} ${card.company || ''} ${card.slug}`.toLowerCase()
    return text.includes(query.toLowerCase()) && (status === 'all' || card.status === status)
  }).sort((a, b) => sort === 'full_name'
    ? cardDisplayName(a).localeCompare(cardDisplayName(b))
    : String(b[sort] || '').localeCompare(String(a[sort] || '')))

  async function updateStatus(card, nextStatus) {
    const { error: updateError } = await requireSupabase().from('digital_cards').update({ status: nextStatus }).eq('id', card.id)
    if (updateError) window.alert(`Could not update card: ${updateError.message}`)
    else refresh()
  }
  async function duplicate(card) {
    const copy = { ...card }
    delete copy.id
    delete copy.created_at
    delete copy.updated_at
    const copiedImages = []
    for (const field of ['profile_image', 'company_logo', 'cover_image']) {
      const sourcePath = copy[field]
      if (!sourcePath || safeWebUrl(sourcePath)) continue
      const fileName = sourcePath.split('/').pop()
      const targetPath = `${session.user.id}/${crypto.randomUUID()}-${fileName}`
      const { error: copyError } = await requireSupabase().storage.from('card-media').copy(sourcePath, targetPath)
      if (copyError) {
        if (copiedImages.length) {
          const { error: cleanupError } = await requireSupabase().storage.from('card-media').remove(copiedImages)
          if (cleanupError) window.alert(`Image copy failed and temporary files could not be removed: ${cleanupError.message}`)
        }
        window.alert(`Could not duplicate the card's images: ${copyError.message}`)
        return
      }
      copiedImages.push(targetPath)
      copy[field] = targetPath
    }
    const slug = `${card.slug}-copy`
    const { error: insertError } = await requireSupabase().from('digital_cards').insert({ ...copy, slug, full_name: `${cardDisplayName(card)} (copy)`, status: 'draft' })
    if (insertError) {
      if (copiedImages.length) {
        const { error: cleanupError } = await requireSupabase().storage.from('card-media').remove(copiedImages)
        if (cleanupError) window.alert(`Card duplication failed and copied images could not be removed: ${cleanupError.message}`)
      }
      window.alert(`Could not duplicate card: ${insertError.message}`)
    }
    else {
      setToast('Draft copy created.')
      refresh()
    }
  }
  async function remove(card) {
    if (!window.confirm(`Delete ${cardDisplayName(card)}'s card? This action cannot be undone.`)) return
    const { error: deleteError } = await requireSupabase().from('digital_cards').delete().eq('id', card.id)
    if (deleteError) window.alert(`Could not delete card: ${deleteError.message}`)
    else {
      const imagePaths = [card.profile_image, card.company_logo, card.cover_image].filter((path) => path && !safeWebUrl(path))
      if (imagePaths.length) {
        const { error: cleanupError } = await requireSupabase().storage.from('card-media').remove(imagePaths)
        if (cleanupError) window.alert(`The card was deleted, but its private image files could not be removed: ${cleanupError.message}`)
      }
      refresh()
    }
  }
  async function copyUrl(slug) {
    try {
      await copyText(publicCardUrl(slug))
      setToast('Public URL copied.')
    } catch (copyError) { window.alert(copyError.message) }
  }
  return <><PageTitle title="Digital cards" subtitle="Create and manage every profile and physical card in your workspace." action={<><button className="button button-outline" type="button" onClick={openCreateInventoryDialog}><Icon name="nfc" size={18} /> Create unclaimed card</button><Link className="button button-yellow" to="/admin/cards/new"><Icon name="plus" size={18} /> Create admin-managed card</Link></>} />
    {error && <div className="form-error">{error}</div>}
    <section className="panel cards-panel"><div className="filters-row"><label className="search-field"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, company, or slug…" /></label><div className="filter-controls"><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option></select><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort cards"><option value="updated_at">Recently updated</option><option value="created_at">Date created</option><option value="full_name">Name</option></select></div></div>
      {loading ? <div className="empty-small"><span className="spinner" />Loading cards…</div> : filtered.length ? <div className="table-wrap"><table className="cards-table"><thead><tr><th>PROFILE</th><th>PERMANENT URL</th><th>PROFILE</th><th>INVENTORY / CODE</th><th>VIEWS</th><th>UPDATED</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map((card) => <tr key={card.id}><td><div className="table-person">{card.profile_image ? <MediaImage path={card.profile_image} alt="" /> : <span className="table-initial">{card.full_name?.slice(0, 1) || '?'}</span>}<span><strong>{card.full_name}</strong><small>{card.job_title || card.company || 'Digital profile'}</small></span></div></td><td><span className="slug-cell">{publicCardPath(card.slug)}</span></td><td><StatusBadge status={card.status} /></td><td><span className="status-badge status-draft">{card.management_type === 'self-service' ? card.inventory_status?.replace('_', ' ') : 'Admin-managed'}</span>{card.management_type === 'self-service' && <><small className="code-status">Code: {activationStatuses[card.id] || 'checking…'}</small>{['unclaimed', 'pending_activation'].includes(card.inventory_status) && <button type="button" className="text-action" disabled={inventoryBusy} onClick={() => reissueActivationCode(card)}>Reissue code</button>}</>}</td><td>{viewCounts[card.id] || 0}</td><td>{formatDate(card.updated_at)}</td><td><div className="row-actions">{card.management_type !== 'self-service' && <Link className="icon-link" title="Edit admin-managed card" to={`/admin/cards/${card.id}/edit`}><Icon name="settings" size={17} /></Link>}{card.status === 'published' && <Link className="icon-link" title="Preview public card" target="_blank" rel="noreferrer" to={publicCardPath(card.slug)}><Icon name="external" size={16} /></Link>}<button className="icon-link" title="Copy permanent URL" onClick={() => copyUrl(card.slug)}><Icon name="copy" size={16} /></button>{card.management_type !== 'self-service' && <button className="text-action" onClick={() => updateStatus(card, card.status === 'published' ? 'draft' : 'published')}>{card.status === 'published' ? 'Unpublish' : 'Publish'}</button>}{card.management_type === 'self-service' && <button className="text-action" onClick={() => setInventoryStatus(card, card.inventory_status === 'suspended' ? (card.owner_account_id ? 'active' : 'unclaimed') : 'suspended')}>{card.inventory_status === 'suspended' ? 'Reactivate' : 'Suspend'}</button>}<button className="text-action danger-action" onClick={() => remove(card)}>Delete</button>{card.management_type !== 'self-service' && <button className="text-action" onClick={() => duplicate(card)}>Duplicate</button>}</div></td></tr>)}</tbody></table></div> : <EmptyState icon="cards" title={query || status !== 'all' ? 'No matching cards' : 'No cards yet'} body={query || status !== 'all' ? 'Try a different search or filter.' : 'Create your first digital profile to get started.'} action={!query && status === 'all' && <Link className="button button-yellow" to="/admin/cards/new">Create a card <Icon name="arrow" size={16} /></Link>} />}
      <Toast message={toast} onClose={() => setToast('')} />
    </section>
    {inventoryDialogOpen && <div className="crop-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInventoryDialogOpen(false) }}>
      <section className="crop-dialog" role="dialog" aria-modal="true" aria-labelledby="inventory-create-title">
        <header><div><h2 id="inventory-create-title">Create an unclaimed card</h2><p>This creates a self-service card ready for customer activation.</p></div><button type="button" className="icon-link" onClick={() => setInventoryDialogOpen(false)} aria-label="Close dialog"><Icon name="close" size={18} /></button></header>
        <div className="field-grid" style={{ padding: 20 }}>
          <label className="field-full">Default display name<input value={inventoryName} onChange={(event) => setInventoryName(event.target.value)} placeholder="e.g. Default Card 123" autoFocus maxLength="120" /></label>
          <label className="field-full">Physical card identifier<input value={inventoryIdentifier} onChange={(event) => setInventoryIdentifier(event.target.value)} placeholder="e.g. ST-2026-TEST-001" /></label>
          <div className="public-url-preview field-full"><span>PERMANENT NFC / QR URL</span><strong>{publicCardUrl(fieldSlug(inventoryName) || 'default-card')}</strong></div>
          <p className="form-hint field-full">The URL slug is generated from this name and will not change when the customer edits their profile name. The card starts Unclaimed.</p>
        </div>
        {inventoryError && <p className="form-error" role="alert">{inventoryError}</p>}
        <footer><button type="button" className="button button-outline" disabled={inventoryBusy} onClick={() => setInventoryDialogOpen(false)}>Cancel</button><button type="button" className="button button-yellow" disabled={inventoryBusy} onClick={createSelfServiceCard}>{inventoryBusy ? 'Creating…' : 'Create unclaimed card'}</button></footer>
      </section>
    </div>}
    {activationResult && <div className="crop-dialog-backdrop" role="presentation"><section className="crop-dialog" role="dialog" aria-modal="true" aria-labelledby="activation-code-title">
      <header><div><h2 id="activation-code-title">Unclaimed card created</h2><p>Copy the code now. It is stored as a hash and cannot be viewed again after this dialog closes.</p></div></header>
      <div className="field-grid" style={{ padding: 20 }}>
        <label className="field-full">Display name<input value={activationResult.name} readOnly /></label>
        <label className="field-full">Card identifier<input value={activationResult.identifier} readOnly /></label>
        <label className="field-full">Permanent public URL<input value={publicCardUrl(activationResult.slug)} readOnly /></label>
        <label className="field-full">One-time activation code<input value={activationResult.code} readOnly /></label>
        <p className="form-hint field-full">Give the activation code to the card recipient separately from the public URL.</p>
        {inventoryError && <p className="form-error field-full" role="alert">{inventoryError}</p>}
      </div>
      <footer><button type="button" className="button button-outline" onClick={async () => {
        try {
          await copyText(publicCardUrl(activationResult.slug))
          setToast('Permanent card URL copied.')
        } catch (copyError) { setInventoryError(copyError.message) }
      }}>Copy URL</button><button type="button" className="button button-yellow" onClick={async () => {
        try {
          await copyText(activationResult.code)
          setToast('Activation code copied. Store it securely before closing this dialog.')
        } catch (copyError) { setInventoryError(copyError.message) }
      }}>Copy activation code</button><button type="button" className="button button-dark" onClick={() => {
        if (window.confirm('Have you saved the activation code? It cannot be retrieved after closing.')) setActivationResult(null)
      }}>Done</button></footer>
    </section></div>}
  </>
}

function fieldSlug(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function shortProfileSlug(value) {
  const words = value.trim().split(/\s+/).filter(Boolean)
  return fieldSlug(words.length > 1 ? `${words[0]} ${words[words.length - 1]}` : value)
}

function CardEditorPage({ editing = false, customerMode = false, cardId }) {
  const { id: routeId } = useParams()
  const id = cardId || routeId
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [generatedDraftId] = useState(() => crypto.randomUUID())
  const draftId = editing ? id : (searchParams.get('draft') || generatedDraftId)
  const { session } = useAuth()
  const originalImages = useRef([])
  const uploadedImages = useRef([])
  const savedCard = useRef(null)
  const savedDraftState = useRef('')
  const baseUpdatedAt = useRef(null)
  const saving = useRef(false)
  const draftKey = `syntap:card-editor-draft:${editing ? `card:${id}` : `new:${draftId}`}`
  const [card, setCard] = useState(EMPTY_CARD)
  const [slugTouched, setSlugTouched] = useState(editing)
  const [loading, setLoading] = useState(editing)
  const [draftReady, setDraftReady] = useState(false)
  const [draftNotice, setDraftNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [crop, setCrop] = useState(null)
  const latestDraft = useRef({ card, slugTouched })

  useEffect(() => {
    if (!editing && !searchParams.has('draft')) {
      setSearchParams({ draft: draftId }, { replace: true })
    }
  }, [draftId, editing, searchParams, setSearchParams])

  useEffect(() => {
    let active = true
    let draft = null
    try {
      const stored = sessionStorage.getItem(draftKey)
      if (stored) draft = JSON.parse(stored)
    } catch (storageError) {
      window.setTimeout(() => setDraftNotice(`Local draft storage is unavailable: ${storageError.message}. Your changes will remain in memory while this editor is open.`), 0)
    }

    const initialize = async () => {
      if (editing) {
        let cardQuery = requireSupabase().from('digital_cards').select('*').eq('id', id)
        if (customerMode) cardQuery = cardQuery.eq('owner_account_id', session.user.id).eq('management_type', 'self-service')
        const { data, error: fetchError } = await cardQuery.single()
        if (!active) return
        if (fetchError) {
          setError(fetchError.message)
          setLoading(false)
          return
        }
        const normalized = {
          ...EMPTY_CARD,
          ...data,
          full_name: String(data.full_name || ''),
          theme_settings: normalizedCardThemeSettings(data.theme_settings),
          section_settings: { ...DEFAULT_SECTIONS, ...data.section_settings },
          social_links: data.social_links || [],
          showcase_items: normalizeShowcaseItems(data.showcase_items, data.showcase_images),
          payment_methods: normalizePaymentMethods(data.payment_methods, true),
          gaming_accounts: normalizeGamingAccounts(data.gaming_accounts, true),
          showcase_images: Array.isArray(data.showcase_images)
            ? data.showcase_images
            : showcaseImagePaths(normalizeShowcaseItems(data.showcase_items)),
        }
        baseUpdatedAt.current = data.updated_at
        originalImages.current = [
          normalized.profile_image,
          normalized.company_logo,
          normalized.cover_image,
          ...normalized.showcase_images,
          ...normalized.payment_methods.map((method) => method.qr_image),
        ].filter(Boolean)
        const draftMatchesSavedVersion = draft?.baseUpdatedAt === data.updated_at
        if (draft?.version === 1 && draft.cardId === id && draft.card && draftMatchesSavedVersion) {
          const restored = {
            ...normalized,
            ...draft.card,
            full_name: String(draft.card.full_name || ''),
            theme_settings: normalizedCardThemeSettings(draft.card.theme_settings),
            section_settings: { ...DEFAULT_SECTIONS, ...draft.card.section_settings },
            social_links: Array.isArray(draft.card.social_links) ? draft.card.social_links : [],
            showcase_items: normalizeShowcaseItems(draft.card.showcase_items, draft.card.showcase_images),
            payment_methods: normalizePaymentMethods(draft.card.payment_methods, true),
            gaming_accounts: normalizeGamingAccounts(draft.card.gaming_accounts, true),
            showcase_images: showcaseImagePaths(normalizeShowcaseItems(draft.card.showcase_items, draft.card.showcase_images)),
          }
          setCard(restored)
          setSlugTouched(Boolean(draft.slugTouched))
          setSuccess('Restored your unfinished local draft.')
          savedDraftState.current = JSON.stringify({ card: restored, slugTouched: Boolean(draft.slugTouched) })
        } else {
          setCard(normalized)
          savedDraftState.current = JSON.stringify({ card: normalized, slugTouched: true })
        }
        savedCard.current = normalized
        setLoading(false)
      } else {
        const initial = { ...EMPTY_CARD, theme_settings: { ...DEFAULT_THEME_SETTINGS }, section_settings: { ...DEFAULT_SECTIONS }, social_links: [], showcase_images: [], showcase_items: [], payment_methods: [], gaming_accounts: [] }
        if (draft?.version === 1 && draft.draftId === draftId && draft.card) {
          const restored = {
            ...initial,
            ...draft.card,
            full_name: String(draft.card.full_name || ''),
            theme_settings: normalizedCardThemeSettings(draft.card.theme_settings),
            section_settings: { ...DEFAULT_SECTIONS, ...draft.card.section_settings },
            social_links: Array.isArray(draft.card.social_links) ? draft.card.social_links : [],
            showcase_items: normalizeShowcaseItems(draft.card.showcase_items, draft.card.showcase_images),
            payment_methods: normalizePaymentMethods(draft.card.payment_methods, true),
            gaming_accounts: normalizeGamingAccounts(draft.card.gaming_accounts, true),
            showcase_images: showcaseImagePaths(normalizeShowcaseItems(draft.card.showcase_items, draft.card.showcase_images)),
          }
          setCard(restored)
          setSlugTouched(Boolean(draft.slugTouched))
          setSuccess('Restored your unfinished local draft.')
          savedDraftState.current = JSON.stringify({ card: restored, slugTouched: Boolean(draft.slugTouched) })
        } else {
          setCard(initial)
          savedDraftState.current = JSON.stringify({ card: initial, slugTouched: false })
        }
        savedCard.current = initial
      }
      if (active) setDraftReady(true)
    }
    initialize().catch((loadError) => {
      if (active) {
        setError(`Could not load this card: ${loadError.message}`)
        setLoading(false)
      }
    })
    return () => { active = false }
  }, [draftKey, draftId, id, editing, customerMode, session.user.id])

  useEffect(() => {
    if (!draftReady) return undefined
    const current = JSON.stringify({ card, slugTouched })
    if (current === savedDraftState.current) return undefined
    const timeout = window.setTimeout(() => {
      try {
        sessionStorage.setItem(draftKey, JSON.stringify({
          version: 1,
          cardId: editing ? id : null,
          draftId: editing ? null : draftId,
          baseUpdatedAt: editing ? baseUpdatedAt.current : null,
          card,
          slugTouched,
          savedAt: Date.now(),
        }))
        setDraftNotice('')
      } catch (storageError) {
        setDraftNotice(`Could not save a local draft: ${storageError.message}. Your changes remain in memory until you leave this editor.`)
      }
    }, 350)
    return () => window.clearTimeout(timeout)
  }, [card, draftReady, draftId, draftKey, editing, id, slugTouched])

  useEffect(() => {
    latestDraft.current = { card, slugTouched }
  }, [card, slugTouched])

  useEffect(() => () => {
    const current = latestDraft.current
    if (!draftReady || JSON.stringify(current) === savedDraftState.current) return
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({
        version: 1,
        cardId: editing ? id : null,
        draftId: editing ? null : draftId,
        baseUpdatedAt: editing ? baseUpdatedAt.current : null,
        ...current,
        savedAt: Date.now(),
      }))
    } catch (storageError) {
      console.error('Could not flush the local card draft before leaving:', storageError.message)
    }
  }, [draftKey, draftReady, draftId, editing, id])

  useEffect(() => {
    if (!draftReady || JSON.stringify({ card, slugTouched }) === savedDraftState.current) return undefined
    const warnBeforeLeave = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeLeave)
    return () => window.removeEventListener('beforeunload', warnBeforeLeave)
  }, [card, draftReady, slugTouched])

  function update(key, value) {
    setCard((current) => {
      const next = { ...current, [key]: value }
      if (key === 'full_name' && !slugTouched) next.slug = shortProfileSlug(value)
      return next
    })
  }
  function useShortSlug() {
    const slug = shortProfileSlug(card.full_name)
    if (!slug) {
      setError('Add a full name before creating a short profile link.')
      return
    }
    setError('')
    setSlugTouched(true)
    update('slug', slug)
  }
  function updateTheme(key, value) {
    setCard((current) => ({ ...current, theme_settings: { ...current.theme_settings, [key]: value } }))
  }
  function updateSection(key, value) {
    setCard((current) => ({ ...current, section_settings: { ...current.section_settings, [key]: value } }))
  }
  async function uploadImage(event, field) {
    const file = event.target.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Choose a JPEG, PNG, WebP, or GIF image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Images must be 5 MB or smaller.')
      return
    }
    setError('')
    setCrop({ file, field })
  }

  async function uploadShowcaseImage(event, replaceIndex = null) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Choose a JPEG, PNG, WebP, or GIF image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Showcase images must be 5 MB or smaller.')
      return
    }
    if (replaceIndex === null && card.showcase_items.length >= 6) {
      setError('A showcase can contain up to six photos.')
      return
    }
    setBusy(true)
    setError('')
    const path = makeUploadPath(session.user.id, file, customerMode ? id : null)
    try {
      const { error: uploadError } = await requireSupabase().storage.from('card-media').upload(path, file, { upsert: false })
      if (uploadError) throw uploadError
      uploadedImages.current.push(path)
      setCard((current) => {
        const showcaseItems = [...current.showcase_items]
        if (replaceIndex === null) showcaseItems.push({ image: path, title: '', description: '' })
        else showcaseItems[replaceIndex] = { ...showcaseItems[replaceIndex], image: path }
        return {
          ...current,
          showcase_items: showcaseItems,
          showcase_images: showcaseImagePaths(showcaseItems),
        }
      })
    } catch (uploadError) {
      setError(`Showcase image upload failed: ${uploadError.message}`)
    } finally {
      setBusy(false)
    }
  }

  function updateShowcaseItem(index, key, value) {
    setCard((current) => ({
      ...current,
      showcase_items: current.showcase_items.map((item, itemIndex) => (
        itemIndex === index ? { ...item, [key]: value } : item
      )),
    }))
  }

  function moveShowcaseItem(index, offset) {
    setCard((current) => {
      const targetIndex = index + offset
      if (targetIndex < 0 || targetIndex >= current.showcase_items.length) return current
      const showcaseItems = [...current.showcase_items]
      const [item] = showcaseItems.splice(index, 1)
      showcaseItems.splice(targetIndex, 0, item)
      return {
        ...current,
        showcase_items: showcaseItems,
        showcase_images: showcaseImagePaths(showcaseItems),
      }
    })
  }

  function removeShowcaseItem(index) {
    setCard((current) => {
      const showcaseItems = current.showcase_items.filter((_, itemIndex) => itemIndex !== index)
      return {
        ...current,
        showcase_items: showcaseItems,
        showcase_images: showcaseImagePaths(showcaseItems),
      }
    })
  }

  function updateProfileEntry(collection, index, key, value) {
    setCard((current) => ({
      ...current,
      [collection]: current[collection].map((item, itemIndex) => (
        itemIndex === index ? { ...item, [key]: value } : item
      )),
    }))
  }

  function moveProfileEntry(collection, index, offset) {
    setCard((current) => {
      const entries = [...current[collection]]
      const targetIndex = index + offset
      if (targetIndex < 0 || targetIndex >= entries.length) return current
      const [entry] = entries.splice(index, 1)
      entries.splice(targetIndex, 0, entry)
      return { ...current, [collection]: entries }
    })
  }

  function removeProfileEntry(collection, index) {
    setCard((current) => ({
      ...current,
      [collection]: current[collection].filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  function addPaymentMethod() {
    setCard((current) => current.payment_methods.length >= MAX_PAYMENT_METHODS
      ? current
      : ({
        ...current,
        payment_methods: [...current.payment_methods, {
          id: crypto.randomUUID(),
          provider: PAYMENT_PROVIDERS[0].name,
          account_name: '',
          identifier: '',
          description: '',
          payment_link: '',
          qr_image: '',
        }],
      }))
  }

  function addGamingAccount() {
    setCard((current) => ({
      ...current,
      gaming_accounts: [...current.gaming_accounts, {
        id: crypto.randomUUID(),
        game: GAMING_PLATFORMS[0].name,
        player_id: '',
        display_name: '',
        server: '',
        profile_url: '',
      }],
    }))
  }

  async function uploadPaymentQr(event, index) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Choose a JPEG, PNG, WebP, or GIF QR image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('QR images must be 2 MB or smaller.')
      return
    }
    setBusy(true)
    setError('')
    const path = makeUploadPath(session.user.id, file, customerMode ? id : null)
    try {
      const { error: uploadError } = await requireSupabase().storage.from('card-media').upload(path, file, { upsert: false })
      if (uploadError) throw uploadError
      uploadedImages.current.push(path)
      updateProfileEntry('payment_methods', index, 'qr_image', path)
    } catch (uploadError) {
      setError(`QR image upload failed: ${uploadError.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function applyCroppedImage(file, field) {
    if (file.size > 5 * 1024 * 1024) {
      setError('The cropped image is larger than 5 MB. Use a smaller source image or crop a smaller area.')
      setCrop(null)
      return
    }
    setBusy(true)
    setError('')
    const path = makeUploadPath(session.user.id, file, customerMode ? id : null)
    try {
      const { error: uploadError } = await requireSupabase().storage.from('card-media').upload(path, file, { upsert: false })
      if (uploadError) setError(uploadError.message)
      else {
        uploadedImages.current.push(path)
        update(field, path)
      }
    } catch (uploadError) {
      setError(`Image upload failed: ${uploadError.message}`)
    } finally {
      setBusy(false)
      setCrop(null)
    }
  }

  async function recropImage(field) {
    const path = card[field]
    if (!path) return
    setError('')
    try {
      let imageUrl = safeWebUrl(path)
      if (!imageUrl) {
        const { data, error: signedUrlError } = await requireSupabase().storage.from('card-media').createSignedUrl(path, 3600)
        if (signedUrlError) throw signedUrlError
        imageUrl = data.signedUrl
      }
      const response = await fetch(imageUrl)
      if (!response.ok) throw new Error(`Image download failed (${response.status}).`)
      const blob = await response.blob()
      const type = ['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) ? blob.type : 'image/jpeg'
      const extension = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'
      setCrop({ field, file: new File([blob], `${field}.${extension}`, { type }) })
    } catch (imageError) {
      setError(`Could not open this image for cropping: ${imageError.message}`)
    }
  }

  async function removeImage(field) {
    const path = card[field]
    if (!path) return
    if (uploadedImages.current.includes(path)) {
      setBusy(true)
      try {
        const { error: removeError } = await requireSupabase().storage.from('card-media').remove([path])
        if (removeError) {
          setError(`Could not remove uploaded image: ${removeError.message}`)
          return
        }
        uploadedImages.current = uploadedImages.current.filter((item) => item !== path)
      } catch (removeError) {
        setError(`Could not remove uploaded image: ${removeError.message}`)
        return
      } finally {
        setBusy(false)
      }
    }
    update(field, '')
  }
  async function save(event, publish = false, unpublish = false) {
    event?.preventDefault()
    if (saving.current) return
    saving.current = true
    setBusy(true)
    setError('')
    setSuccess('')
    const slug = customerMode ? (savedCard.current?.slug || card.slug) : fieldSlug(card.slug)
    try {
      const email = String(card.email || '').trim()
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Enter a valid email address before saving.')
        return
      }
      if (!slug) {
        setError('Choose a valid public URL slug.')
        return
      }
      if (!customerMode && RESERVED_PUBLIC_SLUGS.has(slug) && (!editing || savedCard.current?.slug !== slug)) {
        setError('This slug is reserved for SynTap navigation. Choose another public URL.')
        return
      }
      if (card.map_url.trim() && !isGoogleMapsUrl(card.map_url)) {
        setError('Enter a valid Google Maps link, such as https://maps.google.com/...')
        return
      }
      const socialLinks = []
      for (const social of card.social_links) {
        const url = String(social.url || '').trim()
        if (!url) continue
        if (!resolveSocialUrl(social.platform, url)) {
          setError(`Enter a valid ${socialPlatformName(social.platform) || 'social'} username or profile URL.`)
          return
        }
        socialLinks.push({ ...social, platform: socialPlatformName(social.platform), url })
      }
      const paymentMethods = normalizePaymentMethods(card.payment_methods)
        .map((method) => ({ ...method, provider: method.provider.trim() }))
        .filter(hasPaymentDetails)
      if (card.payment_methods.length > MAX_PAYMENT_METHODS || paymentMethods.length > MAX_PAYMENT_METHODS) {
        setError('You can add up to 2 payment methods to each profile.')
        return
      }
      for (const method of paymentMethods) {
        if (!method.provider) {
          setError('Choose a payment provider for each payment method with details.')
          return
        }
        if (method.payment_link.trim() && !safeWebUrl(method.payment_link)) {
          setError(`Enter a valid payment link for ${method.provider}.`)
          return
        }
      }
      const gamingAccounts = normalizeGamingAccounts(card.gaming_accounts)
        .map((account) => ({ ...account, game: account.game.trim() }))
        .filter(hasGamingDetails)
      for (const account of gamingAccounts) {
        if (!account.game) {
          setError('Choose a game for each gaming account with details.')
          return
        }
        if (account.profile_url.trim() && !safeWebUrl(account.profile_url)) {
          setError(`Enter a valid profile URL for ${account.game}.`)
          return
        }
      }
      const { data: existingSlug, error: slugError } = await requireSupabase().from('digital_cards').select('id').eq('slug', slug).maybeSingle()
      if (slugError) {
        setError(slugError.message)
        return
      }
      if (existingSlug && (!editing || existingSlug.id !== id)) {
        setError('That public URL is already in use. Choose another slug.')
        return
      }
      const showcaseItems = normalizeShowcaseItems(card.showcase_items, card.showcase_images)
      const editablePayload = {
        full_name: String(card.full_name || '').trim(),
        job_title: card.job_title,
        company: card.company,
        bio: card.bio,
        profile_image: card.profile_image,
        company_logo: card.company_logo,
        cover_image: card.cover_image,
        phone: String(card.phone || '').trim(),
        email,
        whatsapp: card.whatsapp,
        website: card.website,
        address: card.address,
        map_url: card.map_url,
        booking_url: card.booking_url,
        theme_settings: normalizedCardThemeSettings(card.theme_settings),
        section_settings: card.section_settings,
        social_links: socialLinks,
        showcase_images: showcaseImagePaths(showcaseItems),
        showcase_items: showcaseItems,
        payment_methods: paymentMethods,
        gaming_accounts: gamingAccounts,
        slug,
        status: publish ? 'published' : unpublish ? 'draft' : card.status,
      }
      const payload = customerMode
        ? editablePayload
        : { ...card, ...editablePayload }
      const savedProfile = { ...card, ...payload }
      const request = editing
        ? requireSupabase().from('digital_cards').update(payload).eq('id', id).select('id, updated_at').single()
        : requireSupabase().from('digital_cards').insert(payload).select('id, updated_at').single()
      const { data, error: saveError } = await request
      if (saveError) {
        const missingShowcaseColumn = /showcase_images|showcase_items/i.test(saveError.message)
          && ['PGRST204', '42703'].includes(saveError.code)
        const missingAccountsColumns = /payment_methods|gaming_accounts/i.test(saveError.message)
          && ['PGRST204', '42703'].includes(saveError.code)
        const paymentLimitExceeded = saveError.code === '23514'
          && saveError.message.includes('digital_cards_payment_methods_limit')
        setError(paymentLimitExceeded
          ? 'You can add up to 2 payment methods to each profile.'
          : saveError.code === '23505'
          ? 'That public URL is already in use. Choose another slug.'
          : missingAccountsColumns
            ? 'The database is missing Payments and Gaming support. Run supabase/migrations/202612040002_profile_payments_and_gaming.sql, then save this profile again.'
            : missingShowcaseColumn
            ? /showcase_items/i.test(saveError.message)
              ? 'The database is missing per-photo Showcase details. Run supabase/migrations/202612030003_profile_contacts_and_showcase_details.sql, then save this card again.'
              : 'The database is missing Showcase support. Run supabase/migrations/202610270001_add_showcase_images.sql, then save this card again.'
            : saveError.message)
        return
      }
      const currentImages = [
        card.profile_image,
        card.company_logo,
        card.cover_image,
        ...showcaseImagePaths(showcaseItems),
        ...paymentMethods.map((method) => method.qr_image),
      ].filter(Boolean)
      const obsoleteImages = [...new Set([...originalImages.current, ...uploadedImages.current])]
        .filter((path) => !currentImages.includes(path) && !safeWebUrl(path))
      if (obsoleteImages.length) {
        const { error: cleanupError } = await requireSupabase().storage.from('card-media').remove(obsoleteImages)
        if (cleanupError) setError(`Profile saved, but old image files could not be removed: ${cleanupError.message}`)
      }
      originalImages.current = currentImages
      uploadedImages.current = []
      savedCard.current = savedProfile
      baseUpdatedAt.current = data.updated_at
      savedDraftState.current = JSON.stringify({ card: savedProfile, slugTouched: true })
      setCard(savedProfile)
      setSlugTouched(true)
      try {
        sessionStorage.removeItem(draftKey)
        setDraftNotice('')
      } catch (storageError) {
        setDraftNotice(`Profile saved, but the local draft could not be cleared: ${storageError.message}`)
      }
      if (!editing) {
        navigate(`/admin/cards/${data.id}/edit`, { replace: true })
      } else if (customerMode) {
        setSuccess(publish
          ? 'Your profile is published.'
          : unpublish
            ? 'Your profile has been unpublished.'
            : payload.status === 'published'
            ? 'Your published profile has been updated.'
            : 'Your draft has been saved.')
      } else {
        setSuccess(publish
          ? 'Your profile is published.'
          : unpublish
            ? 'Your profile has been unpublished.'
            : payload.status === 'published'
            ? 'Your published profile has been updated.'
            : 'Your draft has been saved.')
      }
    } catch (saveError) {
      setError(`Could not save the profile: ${saveError.message}`)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  function discardDraft() {
    if (!window.confirm('Discard this editor draft and restore the last saved profile?')) return
    try {
      sessionStorage.removeItem(draftKey)
      setDraftNotice('')
    } catch (storageError) {
      setDraftNotice(`Could not remove the local draft: ${storageError.message}`)
    }
    const restored = savedCard.current || { ...EMPTY_CARD, theme_settings: { ...DEFAULT_THEME_SETTINGS }, section_settings: { ...DEFAULT_SECTIONS }, social_links: [], showcase_images: [] }
    const slugWasTouched = editing
    setCard(restored)
    setSlugTouched(slugWasTouched)
    savedDraftState.current = JSON.stringify({ card: restored, slugTouched: slugWasTouched })
    setSuccess('Unfinished changes were discarded.')
  }
  const addSocial = () => setCard((current) => {
    const platform = SOCIAL_PLATFORMS.find((item) => !current.social_links.some((social) => socialPlatformName(social.platform) === item.name))
    return platform
      ? { ...current, social_links: [...current.social_links, { platform: platform.name, url: '', label: '' }] }
      : current
  })
  const updateSocial = (index, key, value) => setCard((current) => {
    if (key === 'platform' && current.social_links.some((social, socialIndex) => (
      socialIndex !== index && socialPlatformName(social.platform) === value
    ))) return current
    return { ...current, social_links: current.social_links.map((item, socialIndex) => socialIndex === index ? { ...item, [key]: value } : item) }
  })
  const canAddSocial = SOCIAL_PLATFORMS.some((platform) => !card.social_links.some((social) => socialPlatformName(social.platform) === platform.name))
  const publicUrl = publicCardUrl(fieldSlug(card.slug || 'your-name'))
  const editorTheme = normalizedTheme(card.theme_settings.theme)
  const imageFields = [
    ['profile_image', 'Profile photo'],
    ...(card.theme_settings.profile_layout === 'large-profile' ? [] : [['cover_image', 'Cover photo (optional)']]),
  ]
  const profileEditorSections = <>
    <section className="panel editor-panel appearance-editor">
      <div className="editor-section-heading"><span className="editor-section-icon">01</span><div><h2>Profile Layout</h2><p>Choose your profile layout and the sections to show.</p></div></div>
      <label>Profile layout<select value={card.theme_settings.profile_layout} onChange={(event) => updateTheme('profile_layout', event.target.value)}><option value="standard">Default Profile</option><option value="large-profile">Large Profile</option></select></label>
      <label>Theme<select value={editorTheme} onChange={(event) => updateTheme('theme', event.target.value)}><option value="light">Light</option><option value="dark">Dark</option><option value="liquid-glass">Liquid Glass</option></select></label>
      <div className="editor-subsection-heading"><strong>Profile sections</strong><small>Hide any section you don't want on your profile.</small></div>
      {Object.entries({ about: 'About', contact: 'Contact details', social: 'Social profiles', location: 'Business location', booking: 'Booking', showcase: 'Showcase', payments: 'Payment methods', gaming: 'Gaming accounts' }).map(([key, label]) => <label className="toggle-row" key={key}><span>{label}</span><input type="checkbox" checked={Boolean(card.section_settings[key])} onChange={(event) => updateSection(key, event.target.checked)} /></label>)}
    </section>
    <section className="panel editor-panel appearance-editor">
      <div className="editor-section-heading"><span className="editor-section-icon">02</span><div><h2>Accent Color</h2><p>Pick a warm accent; text contrast adjusts for readability.</p></div></div>
      <label className="accent-color-control">Accent color<input type="color" value={card.theme_settings.primary} onChange={(event) => updateTheme('primary', event.target.value)} /></label>
    </section>
    <section className="panel editor-panel appearance-editor">
      <div className="editor-section-heading"><span className="editor-section-icon">03</span><div><h2>Button Style</h2><p>Choose how your contact actions look and arrange.</p></div></div>
      <label>Button appearance<select value={normalizedButtonStyle(card.theme_settings.button_appearance)} onChange={(event) => updateTheme('button_appearance', event.target.value)}><option value="soft">Soft</option><option value="outline">Outline</option><option value="gradient">Solid Gradient</option>{card.theme_settings.button_appearance === 'glass' && <option value="glass" disabled>Previously saved style</option>}</select></label>
      <label>Button shape<select value={card.theme_settings.button_shape === 'pill' ? 'pill' : 'rounded'} onChange={(event) => updateTheme('button_shape', event.target.value)}><option value="rounded">Rounded</option><option value="pill">Pill</option></select></label>
      <div className="button-layout-setting"><span>Button layout</span><div className="button-layout-options" role="radiogroup" aria-label="Button layout">
        {['default', 'two-column'].map((layout) => <button key={layout} type="button" className={`button-layout-option${(card.theme_settings.button_layout || 'default') === layout ? ' selected' : ''}`} role="radio" aria-checked={(card.theme_settings.button_layout || 'default') === layout} onClick={() => updateTheme('button_layout', layout)}>
          <span className={`button-layout-preview preview-layout-${layout}`}><i /><i /><i /></span><strong>{layout === 'default' ? 'Default' : 'Two-Column'}</strong>
        </button>)}
      </div></div>
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">04</span><div><h2>Profile Information</h2><p>Add your name, professional details, and profile image.</p></div></div>
      <div className="field-grid">
        <label className="field-full">Full name <small className="optional-label">(Optional)</small><input value={card.full_name} onChange={(event) => update('full_name', event.target.value)} maxLength="120" placeholder="e.g. Alex Santos" /></label>
        <label>Professional title <small className="optional-label">(Optional)</small><input value={card.job_title} onChange={(event) => update('job_title', event.target.value)} maxLength="120" placeholder="e.g. Creative Director" /></label>
        <label>Company or organization <small className="optional-label">(Optional)</small><input value={card.company} onChange={(event) => update('company', event.target.value)} maxLength="120" placeholder="e.g. Northstar Studio" /></label>
      </div>
      <div className="upload-grid">{imageFields.map(([field, label]) => <div className="upload-field" key={field}><span>{label}</span><label className={`upload-box${card[field] ? ' has-image' : ''}`}>{card[field] ? <MediaImage path={card[field]} alt={`${label} preview`} /> : <><b><Icon name="plus" size={17} /></b><small>Upload and crop</small></>}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => uploadImage(event, field)} /></label>{card[field] && <div className="image-actions"><button type="button" className="text-action" disabled={busy} onClick={() => recropImage(field)}>Recrop</button><button type="button" className="text-action danger-action upload-remove" disabled={busy} onClick={() => removeImage(field)}>Remove image</button></div>}</div>)}</div>
      <div className="editor-subsection-heading profile-url-heading"><strong>{customerMode ? 'Permanent card URL' : 'Public profile URL'}</strong><small>{customerMode ? 'This programmed NFC link will not change.' : 'This link is used by the profile, QR code, and NFC card.'}</small></div>
      {customerMode ? <p className="form-hint">Your permanent URL is <strong>{publicCardUrl(card.slug)}</strong>. Changing your display name will not change this link.</p> : <><label>Profile URL slug<div className="slug-input"><span>/</span><input value={card.slug} onChange={(event) => { setSlugTouched(true); update('slug', fieldSlug(event.target.value)) }} placeholder="alex-santos" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></div></label><button type="button" className="button button-outline button-small slug-suggest" onClick={useShortSlug}><Icon name="link" size={15} /> Use short link</button><div className="public-url-preview"><span>PUBLIC URL PREVIEW</span><strong>{publicUrl}</strong></div><p className="form-hint slug-warning">Changing a published profile’s slug changes its URL. Previously shared links and printed QR codes using the old URL will no longer open this profile.</p></>}
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">05</span><div><h2>About</h2><p>Share a short introduction, biography, or description.</p></div></div>
      <label className="field-full">About / description <small className="optional-label">(Optional)</small><textarea rows="4" maxLength="600" value={card.bio} onChange={(event) => update('bio', event.target.value)} placeholder="A few words about what you do and what matters to you." /></label>
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">06</span><div><h2>Contact Information</h2><p>Only the contact actions with details will appear on the public profile.</p></div></div>
      <div className="field-grid">
        <label>Phone number <small className="optional-label">(Optional)</small><input type="tel" value={card.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+1 555 000 0000" /></label>
        <label>Email address <small className="optional-label">(Optional)</small><input type="email" value={card.email} onChange={(event) => update('email', event.target.value)} placeholder="hello@example.com" /></label>
        <label>WhatsApp number <small className="optional-label">(Optional)</small><input type="tel" value={card.whatsapp} onChange={(event) => update('whatsapp', event.target.value)} placeholder="Include country code" /></label>
        <label>Website <small className="optional-label">(Optional)</small><input type="url" value={card.website} onChange={(event) => update('website', event.target.value)} placeholder="https://example.com" /></label>
        <label className="field-full">Booking or appointment URL <small className="optional-label">(Optional)</small><input type="url" value={card.booking_url} onChange={(event) => update('booking_url', event.target.value)} placeholder="https://..." /></label>
        <label className="field-full">Business location <small className="optional-label">(Optional)</small><input value={card.address} onChange={(event) => update('address', event.target.value)} placeholder="Street, city, country" /></label>
        <label className="field-full">Google Maps link <small className="optional-label">(Optional)</small><input type="url" value={card.map_url} onChange={(event) => update('map_url', event.target.value)} placeholder="https://maps.google.com/..." /></label>
      </div>
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">07</span><div><h2>Social Profiles</h2><p>Add usernames or paste a profile URL. SynTap creates the public link for supported platforms.</p></div><button type="button" className="button button-outline button-small" disabled={!canAddSocial} onClick={addSocial}><Icon name="plus" size={15} /> Add platform</button></div>
      {card.social_links.length === 0 ? <p className="form-hint">No social profiles added yet.</p> : card.social_links.map((social, index) => {
        const platformName = socialPlatformName(social.platform)
        const platform = socialPlatformConfig(platformName)
        return <div className="social-row" key={`${index}-${social.platform}`}>
          <span className="social-platform-logo" aria-hidden="true"><SocialBrandIcon platform={platformName} size={20} /></span>
          <select value={platformName} onChange={(event) => updateSocial(index, 'platform', event.target.value)} aria-label="Social platform">
            {!platform && <option value={platformName}>{platformName}</option>}
            {['Popular networks', 'Professional networks', 'Messaging and communities', 'Music, video, and content', 'Other platforms'].map((category) => <optgroup label={category} key={category}>
              {SOCIAL_PLATFORMS.filter((item) => item.category === category).map((item) => <option key={item.name} value={item.name} disabled={card.social_links.some((link, linkIndex) => linkIndex !== index && socialPlatformName(link.platform) === item.name)}>{item.name}</option>)}
            </optgroup>)}
          </select>
          <div className="social-input-field">
            <input type="text" value={socialInputValue(platformName, social.url)} onChange={(event) => updateSocial(index, 'url', event.target.value)} maxLength="300" placeholder={platform?.example || `${platformName} username or profile URL`} aria-label={`${platformName} username or profile URL`} autoCapitalize="none" autoCorrect="off" spellCheck="false" />
            <small>{platform?.hint || 'Enter a username or profile URL. You can include an @ prefix.'}</small>
          </div>
          <input value={social.label || ''} onChange={(event) => updateSocial(index, 'label', event.target.value)} maxLength="60" placeholder="Button label (optional)" aria-label="Social button label (optional)" />
          <button type="button" className="remove-link" aria-label={`Remove ${platformName} profile`} onClick={() => setCard((current) => ({ ...current, social_links: current.social_links.filter((_, linkIndex) => linkIndex !== index) }))}><Icon name="close" size={14} /></button>
        </div>
      })}
      <div className="editor-subsection-heading social-color-heading"><strong>Social media button colors</strong><small>Choose between your profile accent or official platform colors.</small></div>
      <div className="social-color-mode-options" role="radiogroup" aria-label="Social media button color mode">
        <label className={card.theme_settings.social_color_mode === 'accent' ? 'selected' : ''}>
          <input type="radio" name="social-color-mode" value="accent" checked={card.theme_settings.social_color_mode === 'accent'} onChange={() => updateTheme('social_color_mode', 'accent')} />
          <span><strong>Use Profile Accent Color</strong><small>Use one accent across all social buttons.</small></span>
        </label>
        <label className={card.theme_settings.social_color_mode === 'brand' ? 'selected' : ''}>
          <input type="radio" name="social-color-mode" value="brand" checked={card.theme_settings.social_color_mode === 'brand'} onChange={() => updateTheme('social_color_mode', 'brand')} />
          <span><strong>Use Official Social Media Brand Colors</strong><small>Use each platform’s official colors.</small></span>
        </label>
      </div>
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">08</span><div><h2>Showcase <small className="optional-label">(Optional)</small></h2><p>Add up to six photos to highlight your work or business.</p></div></div>
      <p className="form-hint">{card.showcase_items.length} of 6 photos</p>
      {card.showcase_items.length > 0 && <div className="showcase-editor-grid">{card.showcase_items.map((item, index) => <div className="showcase-editor-item" key={`${item.image}-${index}`}><MediaImage path={item.image} alt={`Showcase photo ${index + 1}`} /><div className="showcase-editor-controls"><strong>Photo {index + 1}</strong><button type="button" className="text-action" disabled={busy || index === 0} onClick={() => moveShowcaseItem(index, -1)} aria-label={`Move photo ${index + 1} left`}><Icon name="leftArrow" size={14} /></button><button type="button" className="text-action" disabled={busy || index === card.showcase_items.length - 1} onClick={() => moveShowcaseItem(index, 1)} aria-label={`Move photo ${index + 1} right`}><Icon name="arrow" size={14} /></button><label className="text-action showcase-replace">Replace<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(event) => uploadShowcaseImage(event, index)} /></label><button type="button" className="text-action danger-action" disabled={busy} onClick={() => { if (!window.confirm('Remove this showcase photo and its title and description?')) return; removeShowcaseItem(index) }}>Remove</button></div><div className="showcase-photo-fields"><label>Title <small className="optional-label">(Optional)</small><input value={item.title} onChange={(event) => updateShowcaseItem(index, 'title', event.target.value)} maxLength="100" placeholder="Photo title" /></label><label>Description <small className="optional-label">(Optional)</small><textarea rows="3" value={item.description} onChange={(event) => updateShowcaseItem(index, 'description', event.target.value)} maxLength="300" placeholder="A short description" /></label></div></div>)}</div>}
      {card.showcase_items.length < 6 && <label className="button button-outline button-small showcase-add"><Icon name="plus" size={15} /> Add photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(event) => uploadShowcaseImage(event)} /></label>}
      <p className="form-hint">JPEG, PNG, WebP, or GIF; maximum 5 MB per photo. Reordering is saved with the card.</p>
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">09</span><div><h2>Payments</h2><p>Add optional payment details visitors can open and copy from your profile.</p></div></div>
      <PaymentMethodsEditor
        methods={card.payment_methods}
        onUpdate={(index, key, value) => updateProfileEntry('payment_methods', index, key, value)}
        onAdd={addPaymentMethod}
        onMove={(index, offset) => moveProfileEntry('payment_methods', index, offset)}
        onRemove={(index) => removeProfileEntry('payment_methods', index)}
        onUploadQr={uploadPaymentQr}
        onRemoveQr={(index) => updateProfileEntry('payment_methods', index, 'qr_image', '')}
      />
    </section>
    <section className="panel editor-panel">
      <div className="editor-section-heading"><span className="editor-section-icon">10</span><div><h2>Gaming</h2><p>Show optional gaming accounts and copyable player IDs on your profile.</p></div></div>
      <GamingAccountsEditor
        accounts={card.gaming_accounts}
        onUpdate={(index, key, value) => updateProfileEntry('gaming_accounts', index, key, value)}
        onAdd={addGamingAccount}
        onMove={(index, offset) => moveProfileEntry('gaming_accounts', index, offset)}
        onRemove={(index) => removeProfileEntry('gaming_accounts', index)}
      />
    </section>
  </>
  if (loading) return <div className="empty-small"><span className="spinner" />Loading profile…</div>
  return <><PageTitle title={customerMode ? 'Edit your card' : editing ? 'Edit digital card' : 'Create a digital card'} subtitle={customerMode ? 'Personalize your profile while keeping your NFC link permanent.' : 'Add profile details, contact links, and a personal touch.'} action={<Link className="button button-outline" to={customerMode ? '/my-card' : '/admin/cards'}>{customerMode ? 'Back to my cards' : 'Cancel'}</Link>} />
    {error && <div className="form-error" role="alert">{error}</div>}{draftNotice && <div className="form-warning" role="status">{draftNotice}</div>}{success && <div className="form-success" role="status">{success} {card.status === 'published' && <Link target="_blank" rel="noreferrer" to={publicCardPath(card.slug)}>View profile <Icon name="external" size={13} /></Link>}</div>}
    <form id="card-editor-form" className="editor-grid" noValidate onSubmit={(event) => save(event, false)}>
      <fieldset className="editor-fieldset" disabled={busy}>
      <div className="editor-main">{profileEditorSections}</div>
      <aside className="editor-side">
        <section className="panel live-preview-panel">
          <div className="editor-section-heading"><span className="editor-section-icon"><Icon name="external" size={14} /></span><div><h2>Live preview</h2><p>Matches the public card and updates as you edit.</p></div></div>
          <div className="editor-live-preview"><PublicCardRender card={card} preview /></div>
        </section>
      </aside>
      </fieldset>
    </form>
    <section className="publish-card editor-publish-actions"><span className="publish-dot" /><strong>{card.status === 'published' ? 'Published profile' : 'Saved as draft'}</strong><p>{card.status === 'published' ? 'Your card is publicly available at its permanent URL.' : 'Only published cards can be viewed by visitors.'}</p><div className="editor-publish-buttons"><button type="button" className="button button-yellow full-button" disabled={busy} onClick={(event) => save(event, true)}>{busy ? 'Saving…' : card.status === 'published' ? 'Save and publish' : 'Publish profile'} <Icon name="arrow" size={16} /></button><button type="submit" form="card-editor-form" className="button button-outline full-button" disabled={busy}>{busy ? 'Saving…' : 'Save draft'}</button>{card.status === 'published' && <Link className="button button-outline full-button" to={publicCardPath(card.slug)} target="_blank" rel="noreferrer">View profile <Icon name="external" size={15} /></Link>}{customerMode && card.status === 'published' && <button type="button" className="button button-outline full-button" disabled={busy} onClick={(event) => save(event, false, true)}>Unpublish card</button>}<button type="button" className="text-action danger-action discard-draft" disabled={busy} onClick={discardDraft}>Discard unsaved changes</button></div><small className="draft-storage-note">Text and uploaded image references are saved in this browser session. If an image upload has not completed, select it again after a reload.</small></section>
    {crop && <ImageCropDialog file={crop.file} field={crop.field} onCancel={() => setCrop(null)} onApply={(file) => applyCroppedImage(file, crop.field)} />}
  </>
}

async function makeVcard(card) {
  const escape = (value = '') => String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
  const fullName = String(card.full_name || '').trim()
  const family = fullName.split(' ').slice(-1)[0] || ''
  const given = fullName.split(' ').slice(0, -1).join(' ')
  const lines = ['BEGIN:VCARD', 'VERSION:3.0']
  if (fullName) lines.push(`N:${escape(family)};${escape(given)};;;`, `FN:${escape(fullName)}`)
  if (card.company) lines.push(`ORG:${escape(card.company)}`)
  if (card.job_title) lines.push(`TITLE:${escape(card.job_title)}`)
  if (card.phone) lines.push(`TEL;TYPE=CELL:${escape(card.phone)}`)
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET:${escape(card.email)}`)
  if (card.website) lines.push(`URL:${escape(card.website)}`)
  if (card.address) lines.push(`ADR;TYPE=WORK:;;${escape(card.address)};;;;`)
  lines.push('END:VCARD')
  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
  link.href = url
  if (isIos) link.target = '_blank'
  else link.download = `${fieldSlug(card.full_name || 'contact')}.vcf`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function safeWebUrl(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch { return null }
}

function isGoogleMapsUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    const hostname = url.hostname.toLowerCase()
    if (hostname === 'maps.app.goo.gl') return true
    if (hostname === 'goo.gl') return /^\/maps(?:\/|$)/.test(url.pathname)
    if (/^maps\.google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(hostname)) return true
    const googleHost = hostname.replace(/^www\./, '')
    return (googleHost === 'google.com' || /^google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(googleHost))
      && /^\/maps(?:\/|$)/.test(url.pathname)
  } catch {
    return false
  }
}

function relativeLuminance(color) {
  const match = /^#([0-9a-f]{6})$/i.exec(color || '')
  if (!match) return 1
  const channels = match[1].match(/../g).map((channel) => parseInt(channel, 16) / 255)
  const linear = channels.map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2]
}

function readableTextColor(background) {
  return relativeLuminance(background) > .179 ? '#111827' : '#ffffff'
}

function accessibleAccent(accent, theme) {
  const surface = theme === 'dark' ? '#202630' : '#ffffff'
  const contrast = (first, second) => {
    const [light, dark] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
    return (light + .05) / (dark + .05)
  }
  if (contrast(accent, surface) >= 3) return accent
  const target = readableTextColor(surface)
  const source = accent.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16))
  const destination = target === '#ffffff' ? [255, 255, 255] : [17, 24, 39]
  for (let amount = .05; amount <= 1; amount += .05) {
    const candidate = `#${source.map((channel, index) => Math.round(channel + (destination[index] - channel) * amount).toString(16).padStart(2, '0')).join('')}`
    if (contrast(candidate, surface) >= 3) return candidate
  }
  return target
}

function normalizedTheme(theme) {
  if (theme === 'dark') return 'dark'
  if (theme === 'liquid-glass') return 'liquid-glass'
  return 'light'
}

function normalizedButtonStyle(style) {
  if (style === 'gradient') return 'gradient'
  if (style === 'glass') return 'glass'
  if (style === 'outline') return 'outline'
  if (style === 'soft') return 'soft'
  return 'gradient'
}

function normalizedCardThemeSettings(settings = {}) {
  return {
    ...DEFAULT_THEME_SETTINGS,
    theme: normalizedTheme(settings.theme),
    primary: /^#[0-9a-f]{6}$/i.test(settings.primary || '') ? settings.primary : DEFAULT_THEME_SETTINGS.primary,
    button_appearance: normalizedButtonStyle(settings.button_appearance),
    button_shape: settings.button_shape === 'pill' ? 'pill' : 'rounded',
    alignment: settings.alignment === 'left' ? 'left' : 'center',
    button_layout: settings.button_layout === 'two-column' ? 'two-column' : 'default',
    profile_layout: settings.profile_layout === 'standard' ? 'standard' : 'large-profile',
    social_color_mode: settings.social_color_mode === 'accent' ? 'accent' : 'brand',
  }
}

function ShowcaseGallery({ items, mediaUrls = {}, preview = false }) {
  const trackRef = useRef(null)
  const dragStart = useRef(null)
  const lightboxSwipe = useRef(null)
  const lightboxCloseRef = useRef(null)
  const returnFocusRef = useRef(null)
  const galleryKey = items.map((item) => item.image).join('\u0000')
  const [selection, setSelection] = useState({ galleryKey, index: 0 })
  const [lightboxSelection, setLightboxSelection] = useState(null)
  const activeIndex = selection.galleryKey === galleryKey ? selection.index : 0
  const lightboxIndex = lightboxSelection?.galleryKey === galleryKey
    ? Math.min(lightboxSelection.index, items.length - 1)
    : -1
  const lightboxOpen = lightboxIndex >= 0
  const lightboxItem = lightboxIndex >= 0 ? items[lightboxIndex] : null

  useEffect(() => {
    if (trackRef.current) trackRef.current.scrollTo({ left: 0 })
  }, [galleryKey])

  useEffect(() => {
    if (!lightboxOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    lightboxCloseRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus()
    }
  }, [lightboxOpen])

  useEffect(() => {
    if (!lightboxOpen) return undefined
    function navigateViewer(index) {
      const nextIndex = Math.max(0, Math.min(items.length - 1, index))
      setLightboxSelection({ galleryKey, index: nextIndex })
      setSelection({ galleryKey, index: nextIndex })
      trackRef.current?.scrollTo({ left: nextIndex * (trackRef.current?.clientWidth || 0), behavior: 'smooth' })
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setLightboxSelection(null)
      } else if (event.key === 'ArrowLeft' && lightboxIndex > 0) {
        event.preventDefault()
        navigateViewer(lightboxIndex - 1)
      } else if (event.key === 'ArrowRight' && lightboxIndex < items.length - 1) {
        event.preventDefault()
        navigateViewer(lightboxIndex + 1)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [galleryKey, lightboxIndex, items.length, lightboxOpen])

  function setActiveIndex(index) {
    setSelection({ galleryKey, index })
  }

  function updateActiveIndex(event) {
    const track = event.currentTarget
    if (!track.clientWidth) return
    setActiveIndex(Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / track.clientWidth))))
  }

  function goTo(index) {
    const track = trackRef.current
    if (!track) return
    setActiveIndex(index)
    track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' })
  }

  function openLightbox(index, event) {
    returnFocusRef.current = event.currentTarget
    setLightboxSelection({ galleryKey, index })
  }

  function goToLightbox(index) {
    const nextIndex = Math.max(0, Math.min(items.length - 1, index))
    setLightboxSelection({ galleryKey, index: nextIndex })
    goTo(nextIndex)
  }

  function startLightboxSwipe(event) {
    lightboxSwipe.current = { x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function endLightboxSwipe(event) {
    if (!lightboxSwipe.current) return
    const horizontalDistance = event.clientX - lightboxSwipe.current.x
    const verticalDistance = event.clientY - lightboxSwipe.current.y
    lightboxSwipe.current = null
    if (Math.abs(horizontalDistance) < 48 || Math.abs(horizontalDistance) < Math.abs(verticalDistance)) return
    goToLightbox(lightboxIndex + (horizontalDistance < 0 ? 1 : -1))
  }

  function startMouseDrag(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    dragStart.current = { x: event.clientX, scrollLeft: event.currentTarget.scrollLeft }
    event.currentTarget.classList.add('dragging')
  }

  function moveMouseDrag(event) {
    if (!dragStart.current) return
    event.currentTarget.scrollLeft = dragStart.current.scrollLeft - (event.clientX - dragStart.current.x)
  }

  function endMouseDrag(event) {
    dragStart.current = null
    event.currentTarget.classList.remove('dragging')
  }

  return <section className="public-showcase" aria-label="Showcase gallery">
    <h2 className="public-actions-title">Showcase</h2>
    <div className="public-showcase-carousel">
      <div
        ref={trackRef}
        className="public-showcase-track"
        aria-label="Showcase photos"
        onScroll={updateActiveIndex}
        onPointerDown={startMouseDrag}
        onPointerMove={moveMouseDrag}
        onPointerUp={endMouseDrag}
        onPointerCancel={endMouseDrag}
        onPointerLeave={endMouseDrag}
      >
        {items.map((item, index) => <figure className="public-showcase-slide" key={`${item.image}-${index}`} role="group" aria-roledescription="slide" aria-label={`Photo ${index + 1} of ${items.length}`}>
          <button type="button" className="public-showcase-photo-trigger" onClick={(event) => openLightbox(index, event)} aria-label={`View ${item.title.trim() || `showcase photo ${index + 1}`} larger`}>
            <MediaImage path={item.image} alt="" signedUrl={mediaUrls[item.image]} draggable={false} />
          </button>
          {(item.title.trim() || item.description.trim()) && <figcaption className="public-showcase-caption">
            {item.title.trim() && <strong>{item.title}</strong>}
            {item.description.trim() && <p>{item.description}</p>}
          </figcaption>}
        </figure>)}
      </div>
      {items.length > 1 && <>
        <button type="button" className="showcase-carousel-arrow previous" onClick={() => goTo(Math.max(0, activeIndex - 1))} disabled={preview || activeIndex === 0} tabIndex={preview ? -1 : undefined} aria-label="Previous showcase photo"><Icon name="leftArrow" size={18} /></button>
        <button type="button" className="showcase-carousel-arrow next" onClick={() => goTo(Math.min(items.length - 1, activeIndex + 1))} disabled={preview || activeIndex === items.length - 1} tabIndex={preview ? -1 : undefined} aria-label="Next showcase photo"><Icon name="arrow" size={18} /></button>
        <div className="public-showcase-pagination" role="group" aria-label="Choose showcase photo">
          {items.map((item, index) => <button key={`${item.image}-dot-${index}`} type="button" className={`showcase-pagination-dot${index === activeIndex ? ' active' : ''}`} onClick={() => goTo(index)} disabled={preview} tabIndex={preview ? -1 : undefined} aria-label={`Show photo ${index + 1}`} aria-current={index === activeIndex ? 'true' : undefined} />)}
        </div>
      </>}
    </div>
    {lightboxItem && createPortal(<div className="showcase-lightbox-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setLightboxSelection(null) }}>
      <section className="showcase-lightbox" role="dialog" aria-modal="true" aria-label={`Showcase photo ${lightboxIndex + 1} of ${items.length}`}>
        <button ref={lightboxCloseRef} type="button" className="showcase-lightbox-close" onClick={() => setLightboxSelection(null)} aria-label="Close image viewer"><Icon name="close" size={20} /></button>
        {items.length > 1 && <button type="button" className="showcase-lightbox-arrow previous" onClick={() => goToLightbox(lightboxIndex - 1)} disabled={lightboxIndex === 0} aria-label="Previous showcase photo"><Icon name="leftArrow" size={22} /></button>}
        <figure className="showcase-lightbox-figure" onPointerDown={startLightboxSwipe} onPointerUp={endLightboxSwipe} onPointerCancel={() => { lightboxSwipe.current = null }}>
          <MediaImage path={lightboxItem.image} alt={lightboxItem.title.trim() || `Showcase photo ${lightboxIndex + 1}`} signedUrl={mediaUrls[lightboxItem.image]} draggable={false} />
          {(lightboxItem.title.trim() || lightboxItem.description.trim()) && <figcaption className="showcase-lightbox-caption">
            {lightboxItem.title.trim() && <strong>{lightboxItem.title}</strong>}
            {lightboxItem.description.trim() && <p>{lightboxItem.description}</p>}
          </figcaption>}
        </figure>
        {items.length > 1 && <button type="button" className="showcase-lightbox-arrow next" onClick={() => goToLightbox(lightboxIndex + 1)} disabled={lightboxIndex === items.length - 1} aria-label="Next showcase photo"><Icon name="arrow" size={22} /></button>}
      </section>
    </div>, document.body)}
  </section>
}

function PublicCardRender({ card, mediaUrls = {}, preview = false, onNotice = () => {} }) {
  const [loadedCoverPath, setLoadedCoverPath] = useState('')
  const [qrPath, setQrPath] = useState('')
  const closeQr = useCallback(() => setQrPath(''), [])
  const sections = { ...DEFAULT_SECTIONS, ...card.section_settings }
  const theme = normalizedCardThemeSettings(card.theme_settings || {})
  const themeName = normalizedTheme(theme.theme)
  const fullName = String(card.full_name || '').trim()
  const jobTitle = String(card.job_title || '').trim()
  const companyName = String(card.company || '').trim()
  const bio = String(card.bio || '').trim()
  const phone = String(card.phone || '').trim()
  const email = String(card.email || '').trim()
  const website = safeWebUrl(card.website)
  const mapUrl = isGoogleMapsUrl(card.map_url)
    ? safeWebUrl(card.map_url)
    : String(card.address || '').trim() ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(card.address).trim())}` : null
  const locationLabel = String(card.address || '').trim()
  const booking = safeWebUrl(card.booking_url)
  const whatsapp = String(card.whatsapp || '').replace(/\D/g, '')
  const phoneNumber = phone?.replace(/[^\d+]/g, '')
  const socials = (card.social_links || [])
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const platform = socialPlatformName(item.platform)
      return { ...item, platform, href: resolveSocialUrl(platform, item.url) }
    })
    .filter((item) => item.href)
  const showcaseItems = normalizeShowcaseItems(card.showcase_items, card.showcase_images)
  const paymentMethods = normalizePaymentMethods(card.payment_methods).filter(hasPaymentDetails)
  const gamingAccounts = normalizeGamingAccounts(card.gaming_accounts).filter(hasGamingDetails)
  const buttonStyle = normalizedButtonStyle(theme.button_appearance)
  const buttonShape = theme.button_shape === 'pill' ? 'pill' : 'rounded'
  const largeProfile = theme.profile_layout === 'large-profile'
  const showCover = !largeProfile && Boolean(card.cover_image?.trim())
  const themeAccent = accessibleAccent(theme.primary || DEFAULT_THEME_SETTINGS.primary, themeName)
  const hasVcardData = Boolean(fullName || companyName || jobTitle || phone || email || website || locationLabel)
  const contactActionCount = Number(Boolean(sections.contact && phoneNumber)) * 2
    + Number(Boolean(sections.contact && email))
    + Number(Boolean(sections.contact && whatsapp))
    + Number(Boolean(sections.contact && website))
    + Number(Boolean(sections.booking && booking))
    + Number(Boolean(sections.location && (locationLabel || mapUrl)))
  const hasSocialActions = sections.social && socials.length > 0
  const twoColumnLayout = theme.button_layout === 'two-column'
  const shareInGrid = twoColumnLayout && contactActionCount > 0 && contactActionCount % 2 === 1
  const style = {
    '--card-accent': theme.primary || DEFAULT_THEME_SETTINGS.primary,
    '--card-accent-icon': themeAccent,
    '--accent-foreground': readableTextColor(theme.primary || DEFAULT_THEME_SETTINGS.primary),
  }
  const hasCover = Boolean(showCover && loadedCoverPath === card.cover_image)

  async function share() {
    const url = preview ? publicCardUrl(card.slug) : window.location.href
    try {
      if (navigator.share) {
        await navigator.share({
          title: fullName || 'SynTap profile',
          text: fullName ? `Connect with ${fullName}` : 'View this SynTap profile',
          url,
        })
        onNotice('Profile shared.')
      } else {
        await copyText(url)
        onNotice('Profile link copied.')
      }
    } catch (shareError) {
      if (shareError.name !== 'AbortError') onNotice(`Sharing failed: ${shareError.message}`)
    }
  }

  const shareButton = <button type="button" className={`public-action public-share-action${shareInGrid ? ' public-share-action-inline' : ''}`} onClick={preview ? undefined : share} tabIndex={preview ? -1 : undefined}><span className="public-action-icon"><Icon name="share" size={16} /></span><span className="public-action-copy"><strong>Share profile</strong><small>Send this profile to someone</small></span><Icon name="arrow" size={14} /></button>
  const socialButtons = hasSocialActions && socials.map((social, index) => {
    const brand = socialBrand(social.platform)
    const socialColor = theme.social_color_mode === 'accent'
      ? themeAccent
      : themeName === 'dark' ? (brand.darkColor || brand.color) : brand.color
    const socialGradient = theme.social_color_mode === 'brand' && socialPlatformName(social.platform) === 'Instagram'
      ? 'linear-gradient(110deg, #feda75, #fa7e1e 28%, #d62976 58%, #962fbf 78%, #4f5bd5)'
      : undefined
    return <a key={`${social.platform}-${index}`} className={`public-action public-social-action${socialGradient ? ' public-social-instagram' : ''}`} style={{ '--social-color': socialColor, '--social-foreground': readableTextColor(socialColor), ...(socialGradient ? { '--social-gradient': socialGradient } : {}) }} href={social.href} aria-label={`Open ${social.platform} profile`} tabIndex={preview ? -1 : undefined} target="_blank" rel="noopener noreferrer"><span className="public-action-icon public-social-icon"><SocialBrandIcon platform={social.platform} size={19} /></span><span className="public-action-copy"><strong>{social.label?.trim() || social.platform}</strong><small>Open {social.platform} profile</small></span><Icon name="arrow" size={16} /></a>
  })

  return <>
    <div className={`public-card-page public-theme-${themeName}${themeName === 'dark' ? ' public-dark' : ''}${preview ? ' public-card-preview-mode' : ''}`} style={style}>
    <div className={`public-card-wrap${largeProfile ? ' public-card-wrap-large' : ''}`}><article className={`public-profile public-button-${buttonStyle} public-button-shape-${buttonShape}${theme.button_layout === 'two-column' ? ' public-layout-two-column' : ''}${largeProfile ? ' public-profile-large' : ''}${hasCover ? ' has-cover' : ' no-cover'}${theme.alignment === 'left' ? ' align-left' : ''}`}>
      {showCover && <PublicCover key={card.cover_image} path={card.cover_image} alt={`${fullName || 'Profile'} cover`} signedUrl={mediaUrls[card.cover_image]} onLoad={() => setLoadedCoverPath(card.cover_image)} onError={() => setLoadedCoverPath('')} />}
      <div className="public-profile-body">{largeProfile ? <>
        {(card.profile_image || fullName) && <div className="public-profile-hero"><PublicProfilePhoto path={card.profile_image} name={fullName} signedUrl={mediaUrls[card.profile_image]} /></div>}
        {(fullName || jobTitle || companyName) && <div className="public-profile-identity">
          {fullName && <h1>{fullName}</h1>}
          {(jobTitle || companyName) && <div className="public-identity-meta">
            {jobTitle && <div className="public-identity-detail"><p className="public-job">{jobTitle}</p></div>}
            {companyName && <div className="public-identity-detail"><p className="public-company">{companyName}</p></div>}
          </div>}
        </div>}
      </> : <>
        <PublicProfilePhoto path={card.profile_image} name={fullName} signedUrl={mediaUrls[card.profile_image]} />
        {fullName && <h1>{fullName}</h1>}
        {(jobTitle || companyName) && <div className="public-identity-meta">{jobTitle && <p className="public-job">{jobTitle}</p>}{companyName && <p className="public-company">{companyName}</p>}</div>}
      </>}
        <section className="public-contact-section" aria-label="Contact and profile actions">
          {hasVcardData && <button type="button" className="public-action public-primary-action" onClick={preview ? undefined : () => makeVcard(card)} tabIndex={preview ? -1 : undefined}><span className="public-action-icon"><Icon name="personPlus" size={18} /></span><span className="public-action-copy"><strong>Save contact</strong><small>{fullName ? `Add ${fullName} to your contacts` : 'Add contact details to your address book'}</small></span><Icon name="arrow" size={16} /></button>}
          {contactActionCount > 0 && <div className={`public-actions public-contact-actions-grid${twoColumnLayout ? ' public-actions-two-column' : ''}`}>
          {sections.contact && phoneNumber && <a className="public-action" tabIndex={preview ? -1 : undefined} href={`tel:${phoneNumber}`}><span className="public-action-icon"><Icon name="phone" size={18} /></span><span className="public-action-copy"><strong>Call</strong><small>{phone}</small></span><Icon name="arrow" size={16} /></a>}
          {sections.contact && phoneNumber && <a className="public-action" tabIndex={preview ? -1 : undefined} href={`sms:${phoneNumber}`}><span className="public-action-icon"><Icon name="sms" size={18} /></span><span className="public-action-copy"><strong>Text / SMS</strong><small>Send a text message</small></span><Icon name="arrow" size={16} /></a>}
          {sections.contact && email && <a className="public-action" tabIndex={preview ? -1 : undefined} href={`mailto:${email}`}><span className="public-action-icon"><Icon name="email" size={18} /></span><span className="public-action-copy"><strong>Email</strong><small>{email}</small></span><Icon name="arrow" size={16} /></a>}
          {sections.contact && whatsapp && <a className="public-action" tabIndex={preview ? -1 : undefined} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer"><span className="public-action-icon"><Icon name="whatsapp" size={18} /></span><span className="public-action-copy"><strong>WhatsApp</strong><small>Start a WhatsApp chat</small></span><Icon name="arrow" size={16} /></a>}
          {sections.contact && website && <a className="public-action" tabIndex={preview ? -1 : undefined} href={website} target="_blank" rel="noopener noreferrer"><span className="public-action-icon"><Icon name="external" size={18} /></span><span className="public-action-copy"><strong>Visit website</strong><small>{new URL(website).hostname}</small></span><Icon name="arrow" size={16} /></a>}
          {sections.booking && booking && <a className="public-action" tabIndex={preview ? -1 : undefined} href={booking} target="_blank" rel="noopener noreferrer"><span className="public-action-icon"><Icon name="calendar" size={18} /></span><span className="public-action-copy"><strong>Book an appointment</strong><small>Choose a time to connect</small></span><Icon name="arrow" size={16} /></a>}
          {sections.location && (locationLabel || mapUrl) && <a className="public-action public-directions-action" tabIndex={preview ? -1 : undefined} href={mapUrl} target="_blank" rel="noopener noreferrer"><span className="public-action-icon"><Icon name="location" size={18} /></span><span className="public-action-copy"><strong>Get directions</strong><small>{locationLabel || 'Open business location in Google Maps'}</small></span><Icon name="arrow" size={16} /></a>}
          {shareInGrid && shareButton}
          </div>}
          {!shareInGrid && <div className="public-share-footer">{shareButton}</div>}
        </section>
        {hasSocialActions && <section className="public-social-section" aria-labelledby="public-social-heading">
          <div className="public-social-heading"><h2 id="public-social-heading" className="public-actions-title">Social Media</h2><p className="public-actions-hint">Connect on your preferred platform.</p></div>
          <div className="public-social-actions">{socialButtons}</div>
        </section>}
        {sections.about && bio && <p className="public-bio">{bio}</p>}
        {sections.showcase && showcaseItems.length > 0 && <ShowcaseGallery items={showcaseItems} mediaUrls={mediaUrls} preview={preview} />}
        {sections.payments && <ProfileAccountsSection title="Payments" kind="payment" entries={paymentMethods} preview={preview} onNotice={onNotice} onOpenQr={setQrPath} />}
        {sections.gaming && <ProfileAccountsSection title="Gaming" kind="gaming" entries={gamingAccounts} preview={preview} onNotice={onNotice} onOpenQr={setQrPath} />}
      </div>
    </article></div></div>
    <PaymentQrLightbox path={qrPath} signedUrl={mediaUrls[qrPath]} onClose={closeQr} />
  </>
}

function PublicCardPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [card, setCard] = useState(null)
  const [mediaUrls, setMediaUrls] = useState({})
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    document.title = 'Digital profile'
    return () => { document.title = 'SynTap' }
  }, [])
  useEffect(() => {
    let active = true
    if (!supabase) return () => { active = false }
    let requestInProgress = false
    let initialViewRecorded = false
    let hasLoadedCard = false

    async function refreshCard() {
      if (requestInProgress || !active) return
      requestInProgress = true
      try {
        const client = requireSupabase()
        const { data: publicRows, error: fetchError } = await client.rpc('public_card_by_slug', { profile_slug: slug })
        if (!active) return
        if (fetchError) {
          if (hasLoadedCard) setNotice(`Could not refresh the latest profile: ${fetchError.message}`)
          else setError(fetchError.message)
          return
        }
        const data = publicRows?.[0] || null
        if (!data) {
          hasLoadedCard = false
          setCard(null)
          const { data: previewRows, error: previewError } = await client.rpc('activation_card_preview', { profile_slug: slug })
          if (previewError) throw previewError
          if (previewRows?.[0]?.management_type === 'self-service'
            && ['unclaimed', 'pending_activation'].includes(previewRows[0].inventory_status)) {
            navigate(`/activate/${slug}`, { replace: true })
            return
          }
          const status = previewRows?.[0]?.inventory_status
          setError(status === 'suspended'
            ? 'This digital card has been temporarily suspended. Please contact its owner or SynTap support.'
            : status === 'retired'
              ? 'This digital card is no longer available.'
              : previewRows?.[0]
                ? 'This digital card is not currently published.'
                : 'This digital card could not be found.')
          return
        }
        hasLoadedCard = true
        setCard(data)
        setMediaUrls({})
        setError('')
        const theme = normalizedCardThemeSettings(data.theme_settings || {})
        const showcaseItems = normalizeShowcaseItems(data.showcase_items, data.showcase_images)
        const mediaPaths = [...new Set([
          data.profile_image,
          ...(theme.profile_layout === 'large-profile' ? [] : [data.cover_image]),
          ...showcaseImagePaths(showcaseItems),
          ...normalizePaymentMethods(data.payment_methods).map((method) => method.qr_image),
        ].filter((path) => typeof path === 'string' && path.trim() && !safeWebUrl(path)))]
        if (mediaPaths.length) {
          requireSupabase().storage.from('card-media').createSignedUrls(mediaPaths, 3600).then(({ data: signedUrls, error: signedUrlError }) => {
            if (!active) return
            if (signedUrlError) {
              console.error('Could not load profile images:', signedUrlError.message)
              return
            }
            const resolvedUrls = {}
            signedUrls.forEach(({ path, signedUrl, error: pathError }) => {
              if (pathError) {
                console.error(`Could not load profile image "${path}":`, pathError)
              } else if (path && signedUrl) {
                resolvedUrls[path] = signedUrl
              }
            })
            setMediaUrls(resolvedUrls)
          }).catch((signedUrlError) => {
            if (active) console.error('Could not load profile images:', signedUrlError.message)
          })
        }
        if (!initialViewRecorded) {
          initialViewRecorded = true
          const ref = new URLSearchParams(window.location.search).get('via')
          const attribution = ['qr', 'nfc'].includes(ref) ? ref : 'direct'
          requireSupabase().rpc('record_profile_view', { profile_slug: slug, attribution }).then(({ error: viewError }) => {
            if (viewError) console.error('Profile view was not recorded:', viewError.message)
          }).catch((viewError) => {
            console.error('Profile view was not recorded:', viewError.message)
          })
        }
      } catch (fetchError) {
        if (!active) return
        if (hasLoadedCard) setNotice(`Could not refresh the latest profile: ${fetchError.message}`)
        else setError(fetchError.message)
      } finally {
        requestInProgress = false
        if (active) setLoading(false)
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshCard()
    }
    void refreshCard()
    window.addEventListener('focus', refreshWhenVisible)
    window.addEventListener('pageshow', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const channel = requireSupabase()
      .channel(`public-card-${slug}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'digital_cards',
        filter: `slug=eq.${slug}`,
      }, refreshCard)
      .subscribe()

    return () => {
      active = false
      window.removeEventListener('focus', refreshWhenVisible)
      window.removeEventListener('pageshow', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      requireSupabase().removeChannel(channel)
    }
  }, [navigate, slug])
  useEffect(() => {
    if (card) document.title = [String(card.full_name || '').trim(), String(card.company || '').trim()].filter(Boolean).join(' · ') || 'Digital profile'
  }, [card])
  if (loading) return <div className="full-loader"><span className="spinner" />Loading profile…</div>
  if (error || !card) return <div className="not-found"><span className="section-kicker">PROFILE NOT AVAILABLE</span><h1>This card isn't here.</h1><p>{!supabase ? 'This profile service is not connected yet.' : error || 'This digital card could not be found.'}</p></div>
  return <><PublicCardRender card={card} mediaUrls={mediaUrls} onNotice={setNotice} /><Toast message={notice} onClose={() => setNotice('')} /></>
}

function QrCodesPage() {
  const { cards, loading, error } = useCards()
  const [selected, setSelected] = useState(null)
  const [qrUrl, setQrUrl] = useState('')
  const [qrSvg, setQrSvg] = useState('')
  const [qrError, setQrError] = useState('')
  const [toast, setToast] = useState('')
  const [nfcTags, setNfcTags] = useState([])
  const [tagIdentifier, setTagIdentifier] = useState('')
  const [tagNotes, setTagNotes] = useState('')
  const [nfcError, setNfcError] = useState('')
  const published = cards.filter((card) => (
    card.status === 'published' && card.inventory_status === 'active'
  ) || (
    card.management_type === 'self-service'
    && ['unclaimed', 'pending_activation'].includes(card.inventory_status)
  ))
  useEffect(() => {
    if (!selected) return
    let active = true
    const url = `${publicCardUrl(selected.slug)}?via=qr`
    async function generateCodes() {
      const { default: QRCode } = await import('qrcode')
      const [pngUrl, svg, tagsResult] = await Promise.all([
        QRCode.toDataURL(url, { width: 420, margin: 2, color: { dark: '#171717', light: '#ffffff' }, errorCorrectionLevel: 'H' }),
        QRCode.toString(url, { type: 'svg', width: 420, margin: 2, errorCorrectionLevel: 'H' }),
        requireSupabase().from('nfc_tags').select('*').eq('card_id', selected.id).order('created_at', { ascending: false }),
      ])
      if (!active) return
      if (tagsResult.error) setNfcError(tagsResult.error.message)
      else setNfcTags(tagsResult.data || [])
      setQrUrl(pngUrl)
      setQrSvg(svg)
      setQrError('')
    }
    generateCodes()
      .catch((error) => { if (active) setQrError(error.message) })
    return () => { active = false }
  }, [selected])
  function downloadQr() {
    if (!qrUrl || !selected) return
    const link = document.createElement('a')
    link.href = qrUrl
    link.download = `${selected.slug}-syntap-qr.png`
    link.click()
  }
  function downloadSvg() {
    if (!qrSvg || !selected) return
    const url = URL.createObjectURL(new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${selected.slug}-syntap-qr.svg`
    link.click()
    URL.revokeObjectURL(url)
  }
  async function addNfcTag(event) {
    event.preventDefault()
    if (!tagIdentifier.trim()) {
      setNfcError('Enter an NFC tag identifier or inventory code.')
      return
    }
    const { data, error: insertError } = await requireSupabase().from('nfc_tags')
      .insert({ card_id: selected.id, tag_identifier: tagIdentifier.trim(), notes: tagNotes.trim() })
      .select('*')
      .single()
    if (insertError) setNfcError(insertError.code === '23505' ? 'That NFC tag identifier is already registered.' : insertError.message)
    else {
      setNfcTags((current) => [data, ...current])
      setTagIdentifier('')
      setTagNotes('')
      setNfcError('')
    }
  }
  async function reassignNfcTag(tag, cardId) {
    const { error: updateError } = await requireSupabase().from('nfc_tags').update({ card_id: cardId }).eq('id', tag.id)
    if (updateError) setNfcError(updateError.message)
    else setNfcTags((current) => current.map((item) => item.id === tag.id ? { ...item, card_id: cardId } : item))
  }
  return <>
    <PageTitle title="QR codes" subtitle="Generate permanent QR codes for published profiles and unclaimed inventory cards." />
    {error && <div className="form-error">{error}</div>}
    {loading ? <div className="empty-small"><span className="spinner" />Loading published cards…</div> : published.length === 0 ? <section className="panel"><EmptyState icon="qr" title="No published profiles yet" body="Publish a digital card before generating its QR code." action={<Link className="button button-yellow" to="/admin/cards">Go to digital cards <Icon name="arrow" size={16} /></Link>} /></section> : <div className="qr-layout">
      <section className="panel qr-list"><div className="panel-heading"><div><h2>Published profiles</h2><p>Select a profile to generate its QR code.</p></div></div>{published.map((card) => <button key={card.id} className={`qr-card-row${selected?.id === card.id ? ' selected' : ''}`} onClick={() => { setQrUrl(''); setQrSvg(''); setNfcTags([]); setSelected(card) }}><span className="table-initial">{card.full_name?.slice(0, 1)}</span><span><strong>{card.full_name}</strong><small>{publicCardPath(card.slug)}</small></span><Icon name="arrow" size={16} /></button>)}</section>
      <section className="panel qr-preview-panel">{selected ? <>
        <div className="panel-heading"><div><h2>QR preview</h2><p>Plain, high-contrast code for reliable scanning.</p></div></div>
        {qrError ? <div className="form-error">{qrError}</div> : qrUrl ? <div className="qr-code-frame"><img src={qrUrl} alt={`QR code for ${selected.full_name}`} /><strong>{selected.full_name}</strong><span>{publicCardUrl(selected.slug)}</span></div> : <div className="empty-small"><span className="spinner" />Generating QR code…</div>}
        <div className="qr-actions">
          <button className="button button-yellow" onClick={downloadQr} disabled={!qrUrl}>Download PNG <Icon name="download" size={15} /></button>
          <button className="button button-outline" onClick={downloadSvg} disabled={!qrSvg}>Download SVG <Icon name="download" size={15} /></button>
          <button className="button button-outline" onClick={async () => { try { await copyText(publicCardUrl(selected.slug)); setToast('Public URL copied.') } catch (copyError) { setQrError(copyError.message) } }}>Copy public URL <Icon name="copy" size={16} /></button>
        </div>
        <div className="nfc-instructions"><span className="nfc-icon"><Icon name="nfc" size={18} /></span><span><strong>Program an NFC card</strong><small>Use a compatible device to write this URL to the physical tag. SynTap does not write to NFC hardware.</small></span><button className="text-action" onClick={async () => { try { await copyText(`${publicCardUrl(selected.slug)}?via=nfc`); setToast('NFC-attributed profile URL copied.') } catch (copyError) { setNfcError(copyError.message) } }}>Copy NFC URL</button></div>
        {nfcError && <div className="form-error nfc-error">{nfcError}</div>}
        <div className="nfc-manager">
          <h3>NFC tag inventory</h3>
          <p>Record inventory codes and reassign a registered tag when needed.</p>
          <form className="nfc-form" onSubmit={addNfcTag}><input value={tagIdentifier} onChange={(event) => setTagIdentifier(event.target.value)} maxLength="100" placeholder="Tag identifier or inventory code" aria-label="NFC tag identifier" required /><input value={tagNotes} onChange={(event) => setTagNotes(event.target.value)} maxLength="250" placeholder="Notes (optional)" aria-label="NFC tag notes" /><button className="button button-outline button-small" type="submit">Record tag <Icon name="plus" size={14} /></button></form>
          {nfcTags.length > 0 && <div className="nfc-tag-list">{nfcTags.map((tag) => <div className="nfc-tag-row" key={tag.id}><span><strong>{tag.tag_identifier}</strong><small>{tag.notes || 'No notes'}</small></span><select aria-label={`Assign ${tag.tag_identifier} to profile`} value={tag.card_id} onChange={(event) => reassignNfcTag(tag, event.target.value)}>{published.map((card) => <option key={card.id} value={card.id}>{card.full_name}</option>)}</select></div>)}</div>}
        </div>
      </> : <EmptyState icon="qr" title="Choose a profile" body="Select a published card to preview and download its QR code." />}<Toast message={toast} onClose={() => setToast('')} /></section>
    </div>}
  </>
}

function buildDailyViews(events, range) {
  const chartDays = range === '7' ? 7 : range === '90' ? 30 : 14
  const dailyViews = Array.from({ length: chartDays }, (_, index) => {
    const day = new Date()
    day.setUTCHours(0, 0, 0, 0)
    day.setUTCDate(day.getUTCDate() - (chartDays - index - 1))
    const dayKey = day.toISOString().slice(0, 10)
    return {
      label: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(day),
      count: events.filter((event) => event.view_date === dayKey).reduce((total, event) => total + Number(event.view_count), 0),
    }
  })
  return { chartDays, dailyViews }
}

function AnalyticsPage() {
  const [events, setEvents] = useState([])
  const [dailyEvents, setDailyEvents] = useState([])
  const [cards, setCards] = useState([])
  const [range, setRange] = useState('30')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      const client = requireSupabase()
      const [eventResult, dailyResult, cardResult] = await Promise.all([
        client.rpc('admin_analytics', { days_back: Number(range) }),
        client.rpc('admin_daily_analytics', { days_back: Number(range) }),
        client.from('digital_cards').select('id, full_name, slug, status'),
      ])
      if (!active) return
      if (eventResult.error || dailyResult.error || cardResult.error) setError(eventResult.error?.message || dailyResult.error?.message || cardResult.error?.message)
      else { setEvents(eventResult.data || []); setDailyEvents(dailyResult.data || []); setCards(cardResult.data || []); setError('') }
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [range])
  const counts = new Map()
  events.forEach((event) => counts.set(event.card_id, (counts.get(event.card_id) || 0) + Number(event.view_count)))
  const totalViews = events.reduce((total, event) => total + Number(event.view_count), 0)
  const mostViewed = [...cards].filter((card) => card.status === 'published').sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0)).slice(0, 6)
  const qrVisits = events.filter((event) => event.attribution === 'qr').reduce((total, event) => total + Number(event.view_count), 0)
  const nfcVisits = events.filter((event) => event.attribution === 'nfc').reduce((total, event) => total + Number(event.view_count), 0)
  const { chartDays, dailyViews } = buildDailyViews(dailyEvents, range)
  const maxDailyViews = Math.max(1, ...dailyViews.map((day) => day.count))
  return <><PageTitle title="Analytics" subtitle="Privacy-conscious visits recorded for your published profiles." action={<select className="range-select" value={range} onChange={(event) => setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>} />
    {error && <div className="form-error">{error}</div>}
    <div className="stat-grid analytics-stats">{[['Profile views', totalViews], ['QR-attributed visits', qrVisits], ['NFC-attributed visits', nfcVisits]].map(([label, count]) => <div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon name={label === 'Profile views' ? 'chart' : 'qr'} size={18} /></span></div><strong>{loading ? '—' : count}</strong><small>selected period</small></div>)}</div>
    <section className="panel analytics-chart-panel"><div className="panel-heading"><div><h2>Views over time</h2><p>{chartDays} most recent days in the selected period</p></div></div>{loading ? <div className="empty-small"><span className="spinner" />Loading chart…</div> : totalViews ? <div className="daily-chart" role="img" aria-label="Daily profile views bar chart">{dailyViews.map((day) => <div className="chart-column" key={day.label} title={`${day.label}: ${day.count} views`}><span>{day.count || ''}</span><div className="chart-track"><i style={{ height: `${Math.max(day.count ? 8 : 2, (day.count / maxDailyViews) * 100)}%` }} /></div><small>{day.label}</small></div>)}</div> : <EmptyState icon="chart" title="No views in this period" body="Profile visits will appear here when visitors open a published card." />}</section>
    <section className="panel analytics-panel"><div className="panel-heading"><div><h2>Most-viewed profiles</h2><p>Views recorded within the selected period.</p></div></div>{loading ? <div className="empty-small"><span className="spinner" />Loading analytics…</div> : mostViewed.length ? <div className="table-wrap"><table><thead><tr><th>PROFILE</th><th>PUBLIC URL</th><th>VIEWS</th></tr></thead><tbody>{mostViewed.map((card) => <tr key={card.id}><td><div className="table-person"><span className="table-initial">{cardDisplayName(card).slice(0, 1)}</span><span><strong>{cardDisplayName(card)}</strong></span></div></td><td>{publicCardPath(card.slug)}</td><td><strong>{counts.get(card.id) || 0}</strong></td></tr>)}</tbody></table></div> : <EmptyState icon="chart" title="No profile views yet" body="Once visitors open published profiles, recorded views will appear here." />}</section>
    <p className="analytics-footnote">SynTap stores profile view events without collecting visitor identities. QR and NFC attribution is only counted when the corresponding tagged URL is used.</p>
  </>
}

function SettingsPage() {
  const { session } = useAuth()
  const [toast, setToast] = useState('')
  async function signOut() {
    const { error } = await requireSupabase().auth.signOut()
    if (error) setToast(`Could not sign out: ${error.message}`)
  }
  return <><PageTitle title="Settings" subtitle="Manage your administrator session and workspace details." /><section className="panel settings-panel"><div className="settings-section"><div><h2>Administrator account</h2><p>Your account is provisioned by a SynTap administrator. Public registration is disabled.</p></div><div className="settings-account"><span className="topbar-avatar">{session?.user?.email?.slice(0, 1).toUpperCase()}</span><span><strong>{session?.user?.email}</strong><small>Authorized administrator</small></span></div></div><div className="settings-section"><div><h2>Session</h2><p>Sign out of this device when you are finished.</p></div><button className="button button-outline" onClick={signOut}><Icon name="logout" size={17} /> Sign out</button></div><div className="settings-section"><div><h2>Public profile URL</h2><p>Profiles use this deployment's domain. Configure a custom domain in your hosting provider.</p></div><span className="settings-domain">{window.location.origin}</span></div></section><Toast message={toast} type="error" onClose={() => setToast('')} /></>
}

function LegalPage({ terms = false }) {
  return <div className="legal-page"><header className="site-nav"><Brand /><Link className="button button-outline" to="/">Back to home</Link></header><main><span className="section-kicker">SYNTAP</span><h1>{terms ? 'Terms of service' : 'Privacy policy'}</h1><p className="legal-updated">Last updated October 2026</p><p>{terms ? 'SynTap provides digital business card profiles managed by authorized administrators. Visitors may view and use published profiles but cannot edit them.' : 'SynTap is a digital business card platform. This installation stores profile information entered by its administrator and records profile view events to provide workspace analytics.'}</p><h2>{terms ? 'Using SynTap' : 'Information and analytics'}</h2><p>{terms ? 'You agree to use profiles and links lawfully. Profile owners are responsible for the accuracy of the information published on their cards.' : 'Profile details are visible to anyone who visits a published profile. SynTap analytics are first-party event counts and do not intentionally identify visitors. Profile view events may include a broad attribution label such as QR or NFC when the URL explicitly includes it.'}</p><h2>{terms ? 'Availability' : 'Data management'}</h2><p>{terms ? 'Access to the service may be changed or suspended by the installation administrator. No physical NFC tag programming is performed by the website.' : 'Administrators can edit or remove profiles. Database retention and backups are managed by the operator of the connected Supabase project.'}</p><h2>Contact</h2><p>For questions about this SynTap installation, contact its administrator.</p></main><footer className="legal-footer"><Brand /><span>© {CURRENT_YEAR} SynTap</span></footer></div>
}

function NotFoundPage() {
  return <div className="not-found"><Brand /><span className="section-kicker">PAGE NOT FOUND</span><h1>Lost your way?</h1><p>The page you’re looking for doesn’t exist or may have moved.</p><Link className="button button-yellow" to="/">Return home <Icon name="arrow" size={16} /></Link></div>
}

function RoutedApp() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<CustomerLoginPage />} />
    <Route path="/register" element={<CustomerRegistrationPage />} />
    <Route path="/admin/login" element={<LoginPage />} />
    <Route path="/account/login" element={<CustomerLoginPage />} />
    <Route path="/activate/:slug" element={<CardActivationPage />} />
    <Route path="/card/:slug" element={<PublicCardPage />} />
    <Route path="/account" element={<Navigate to="/my-card" replace />} />
    <Route path="/account/settings" element={<CustomerProtectedRoute><CustomerLayout><CustomerSettingsPage /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/account/cards/:id/edit" element={<CustomerProtectedRoute><CustomerLayout><CustomerCardEditorRoute /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/my-card" element={<CustomerProtectedRoute><CustomerLayout><CustomerDashboardPage /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/my-card/settings" element={<CustomerProtectedRoute><CustomerLayout><CustomerSettingsPage /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/my-card/preview" element={<CustomerProtectedRoute><CustomerLayout><CustomerCardEditRedirect /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/my-card/edit" element={<CustomerProtectedRoute><CustomerLayout><CustomerCardEditRedirect /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/my-card/:id/edit" element={<CustomerProtectedRoute><CustomerLayout><CustomerCardEditorRoute /></CustomerLayout></CustomerProtectedRoute>} />
    <Route path="/privacy" element={<LegalPage />} /><Route path="/terms" element={<LegalPage terms />} />
    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
    <Route path="/admin/dashboard" element={<ProtectedRoute><AdminLayout><DashboardPage /></AdminLayout></ProtectedRoute>} />
    <Route path="/admin/cards" element={<ProtectedRoute><AdminLayout><CardsPage /></AdminLayout></ProtectedRoute>} />
    <Route path="/admin/cards/new" element={<ProtectedRoute><AdminLayout><CardEditorPage /></AdminLayout></ProtectedRoute>} />
    <Route path="/admin/cards/:id/edit" element={<ProtectedRoute><AdminLayout><CardEditorPage editing /></AdminLayout></ProtectedRoute>} />
    <Route path="/admin/qr-codes" element={<ProtectedRoute><AdminLayout><QrCodesPage /></AdminLayout></ProtectedRoute>} />
    <Route path="/admin/analytics" element={<ProtectedRoute><AdminLayout><AnalyticsPage /></AdminLayout></ProtectedRoute>} />
    <Route path="/admin/settings" element={<ProtectedRoute><AdminLayout><SettingsPage /></AdminLayout></ProtectedRoute>} />
    <Route path="/:slug" element={<PublicCardPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
}

export default function App() {
  return <BrowserRouter><AuthProvider><RoutedApp /></AuthProvider></BrowserRouter>
}
