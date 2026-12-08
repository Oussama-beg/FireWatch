// Code map: Lightweight i18n (English, French, Arabic) with RTL support. No external dependency.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export const LANGS = [
  { code: 'en', label: 'English', short: 'EN', dir: 'ltr', locale: 'en' },
  { code: 'fr', label: 'Français', short: 'FR', dir: 'ltr', locale: 'fr' },
  // "-u-nu-latn" keeps Western digits (0-9), which is the norm in Algeria.
  { code: 'ar', label: 'العربية', short: 'AR', dir: 'rtl', locale: 'ar-DZ-u-nu-latn' },
]
const STORAGE_KEY = 'firewatch_lang'

const en = {
  'meta.title': 'FireWatch — Community fire reporting',
  'lang.label': 'Language',

  'brand.tag': 'Community fire reporting',
  'nav.home': 'Home', 'nav.welcome': 'Welcome', 'nav.map': 'Map', 'nav.submit': 'Submit report',
  'nav.notifications': 'Notifications', 'nav.history': 'My history', 'nav.settings': 'Settings', 'nav.help': 'Help',
  'nav.reports': 'Report dashboard', 'nav.accounts': 'Account dashboard',
  'nav.toggle': 'Toggle menu', 'nav.mainAria': 'Main navigation', 'nav.authAria': 'Authority navigation', 'nav.switchAria': 'Switch navigation',
  'nav.user': 'User', 'nav.authority': 'Authority',
  'acct.logout': 'Log out', 'acct.login': 'Log in', 'acct.create': 'Create account',
  'footer.tag': 'Report responsibly. Stay safe.', 'footer.help': 'Help & safety',

  'media.preview': 'Selected files preview', 'media.remove': 'Remove {name}',

  'home.eyebrow': 'COMMUNITY FIRE AWARENESS', 'home.h1a': 'See smoke.', 'home.h1b': 'Share a signal.',
  'home.lead': 'Help your community respond faster. Report a possible fire, check the map, and follow incident updates in one place.',
  'home.reportBtn': 'Report an incident', 'home.mapBtn': 'Open live map',
  'home.note': 'Reports appear immediately. Authorities can verify and update them later.',
  'home.newReport': 'New report', 'home.justNow': 'Just now', 'home.incidentMap': 'Incident map', 'home.live': 'Live',
  'home.caption': 'COMMUNITY · AWARENESS · ACTION',
  'home.feedEyebrow': 'PUBLIC FEED', 'home.recent': 'Recent reports', 'home.recentSub': 'Community-submitted reports and official updates.',
  'home.explore': 'Explore map', 'home.errorSuffix': ' — check that the FireWatch API Gateway is running.',
  'home.loading': 'Loading reports…', 'home.emptyTitle': 'No reports yet',
  'home.emptyText': 'When a report is submitted, it will appear here immediately.', 'home.emptyBtn': 'Submit first report',

  'card.attachment': 'Report attachment', 'card.placeholder': 'FIREWATCH REPORT', 'card.member': 'Community member',
  'card.admin': 'Verified administrator', 'card.authority': 'Verified authority', 'card.official': 'Official', 'card.noted': 'Noted',
  'card.noLoc': 'Location not provided', 'card.comments': 'Comments: {n}', 'card.up': 'Thumbs up', 'card.down': 'Thumbs down',
  'card.unknown': 'unknown',

  'welcome.eyebrow': 'FOREST FIRE REPORTING & COMMUNITY AWARENESS', 'welcome.h1a': 'Know sooner.', 'welcome.h1b': 'Stay safer.',
  'welcome.lead': 'FireWatch helps communities share fire reports, explore incidents on a map, and receive location-based updates while authorities provide verification and response information.',
  'welcome.openFeed': 'Open report feed', 'welcome.reportBtn': 'Report an incident', 'welcome.createBtn': 'Create an account',
  'welcome.login': 'Log in', 'welcome.explore': 'Explore public reports ↗',
  'welcome.f1t': 'Explore incidents', 'welcome.f1p': 'Browse public reports and locate incidents on an interactive map.',
  'welcome.f2t': 'Relevant alerts', 'welcome.f2p': 'Choose one or more residential areas to receive nearby-fire notifications.',
  'welcome.f3t': 'Clear verification', 'welcome.f3p': 'Community reports appear immediately; official verification is displayed separately.',
  'welcome.safetyB': 'Safety first', 'welcome.safetyT': 'Never approach a fire to collect information. Contact emergency services when there is immediate danger.',
  'welcome.safetyLink': 'Read safety guidance',

  'auth.artEyebrow': 'YOUR COMMUNITY MATTERS', 'auth.artH1': 'Prepared communities are safer communities.',
  'auth.artP': 'Share what you see, follow reports, and help keep reliable information moving.',
  'auth.eyebrow': 'FIREWATCH ACCOUNT', 'auth.welcomeBack': 'Welcome back', 'auth.createTitle': 'Create your account',
  'auth.loginSub': 'Sign in to manage reports and notifications.', 'auth.registerSub': 'Join your community’s fire-awareness network.',
  'auth.username': 'Username', 'auth.email': 'Email', 'auth.password': 'Password', 'auth.wait': 'Please wait…',
  'auth.newHere': 'New to FireWatch?', 'auth.already': 'Already registered?',
  'auth.authorityNote': 'Authority access is assigned by an administrator; it cannot be selected here.',

  'submit.eyebrow': 'COMMUNITY REPORTING', 'submit.title': 'Report a possible fire',
  'submit.lead': 'Provide the clearest information you can. Do not approach a fire to take photos or collect details.',
  'submit.reportTitle': 'Report title', 'submit.titlePh': 'e.g. Smoke visible near the forest road',
  'submit.description': 'Description', 'submit.descPh': 'What did you see? Include nearby landmarks if known.',
  'submit.category': 'Category', 'submit.locDesc': 'Location description', 'submit.locPh': 'Village, road, landmark…',
  'submit.geo': 'Geographic location', 'submit.geoHelp': 'Optional, but useful for placing the report on the map.',
  'submit.useLoc': 'Use my location', 'submit.lat': 'Latitude', 'submit.lng': 'Longitude',
  'submit.area': 'Report area (optional)',
  'submit.areaHelp': 'Select several map points around the affected area. This is separate from your saved residential alert locations.',
  'submit.areaSelected': 'Selected report area', 'submit.areaPoints': '{name} · {n} selected points', 'submit.areaNone': 'No area boundary selected.',
  'submit.areaSelect': 'Select report area points', 'submit.areaClear': 'Clear area',
  'submit.files': 'Photos and videos', 'submit.filesOpt': '(optional, up to 6 files)',
  'submit.filesHelp': 'Images and MP4, WebM, MOV, M4V or OGV videos; max 100 MB each. Never approach a fire to record it.',
  'submit.notice': 'Your report is published immediately and may be reviewed by an authority officer later.',
  'submit.sending': 'Submitting…', 'submit.publish': 'Publish report', 'submit.needLogin': 'You need to sign in to submit a report.',
  'submit.errGeoSupport': 'Geolocation is not supported by this browser.',
  'submit.errGeoDenied': 'Location permission was denied. You can enter coordinates manually.',
  'submit.errLogin': 'Please log in or create an account before submitting a report.',
  'submit.errMax6': 'Choose no more than six files.', 'submit.errSize': 'Each image or video must be 100 MB or smaller.',
  'submit.areaDefaultName': 'Reported fire area',

  'detail.confirmDelete': 'Delete this report permanently?', 'detail.loading': 'Loading report…',
  'detail.back': '← Back to reports', 'detail.video': 'Incident video', 'detail.image': 'Incident attachment',
  'detail.officialInfo': 'Official information', 'detail.useful': 'Was this report useful?', 'detail.like': 'Like', 'detail.dislike': 'Dislike',
  'detail.edit': 'Edit report', 'detail.delete': 'Delete report', 'detail.noLoc': 'Location not specified',
  'detail.discussion': 'Discussion', 'detail.loginToJoin': 'Log in to join the discussion.', 'detail.authNote': 'Authority note',
  'detail.addComment': 'Add a comment', 'detail.commentPh': 'Share useful information…', 'detail.post': 'Post comment',
  'detail.sideEyebrow': 'REPORT INFORMATION', 'detail.sideTitle': 'Incident details',
  'detail.category': 'Category', 'detail.areaReported': 'Reported affected area', 'detail.boundary': 'Boundary saved · {n} points',
  'detail.status': 'Current status', 'detail.verification': 'Verification', 'detail.official': 'Official',
  'detail.community': 'Community report / not yet official', 'detail.severity': 'Severity',
  'detail.estArea': 'Estimated affected area', 'detail.hectares': '{n} hectares', 'detail.spread': 'Spread direction',
  'detail.containment': 'Containment progress', 'detail.reference': 'Incident reference', 'detail.authUpdate': 'Latest authority update',
  'detail.tags': 'Incident tags', 'detail.viewMap': 'View on map',

  'history.needLogin': 'Log in to view your history', 'history.eyebrow': 'YOUR ACTIVITY', 'history.title': 'Report history',
  'history.lead': 'Reports you have submitted to FireWatch.', 'history.empty': 'You have not submitted any reports yet.',

  'notif.needLogin': 'Sign in to view notifications', 'notif.eyebrow': 'UPDATES', 'notif.title': 'Notifications',
  'notif.lead': 'Nearby fire alerts, authority edits, and comments on your reports. This list refreshes automatically.',
  'notif.manage': 'Manage notification preferences ↗',
  'notif.tabAll': 'All', 'notif.tabNearby': 'Nearby alerts', 'notif.tabOfficial': 'Official updates', 'notif.tabReports': 'My reports',
  'notif.viewReport': 'View report ↗', 'notif.markRead': 'Mark read',
  'notif.emptyNearby': 'No nearby fire alerts yet. Check your alert location and radius in settings.',
  'notif.emptyOther': 'No notifications in this category yet.',

  'auth.accessTitle': 'Authority access required', 'auth.adminTitle': 'Administrator access required',
  'auth.adminText': 'This dashboard is available to administrator accounts.',
  'dash.eyebrow': 'ADMINISTRATOR / AUTHORITY WORKSPACE', 'dash.manage': 'Manage report #{id}', 'dash.title': 'Report dashboard',
  'dash.lead': 'Monitor incoming reports, edit their details, update their status, and remove reports when necessary.',
  'dash.total': 'Total reports', 'dash.officialReports': 'Official reports', 'dash.underReview': 'Under review', 'dash.resolved': 'Resolved',
  'dash.reports': 'Reports', 'dash.reportsSub': 'Review reports and make necessary corrections or status updates.',
  'dash.search': 'Search title or location', 'dash.searchPh': 'Search reports…', 'dash.date': 'Date',
  'dash.allCats': 'All categories', 'dash.verification': 'Verification', 'dash.allReports': 'All reports', 'dash.onlyOfficial': 'Official', 'dash.notOfficial': 'Not official',
  'dash.incidentStatus': 'Incident status', 'dash.allStatuses': 'All statuses', 'dash.clear': 'Clear filters',
  'dash.submitted': 'Submitted {date} · {author}', 'dash.anonymous': 'Anonymous', 'dash.editLink': 'Edit report ↗', 'dash.publicView': 'Public view ↗',
  'dash.officialToggle': 'Official verification', 'dash.save': 'Save report update',
  'dash.noMatch': 'No reports match these filters.', 'dash.noneYet': 'No reports have been submitted yet.',
  'dash.confirmDelete': 'Delete report “{title}”? This cannot be undone.', 'dash.deleted': 'Report deleted.',
  'dash.saved': 'Incident details saved for “{title}”.',
  'dash.noteLabel': 'Authority note', 'dash.notePh': 'Write a note for this report…', 'dash.addNote': 'Add note', 'dash.noteAdded': 'Note added to “{title}”.',

  'edit.needLogin': 'Log in to edit a report', 'edit.eyebrow': 'YOUR REPORT', 'edit.title': 'Edit report',
  'edit.lead': 'Only the report owner or an authority officer can make changes.', 'edit.fieldTitle': 'Title',
  'edit.addFiles': 'Add photos or videos', 'edit.addFilesOpt': '(optional, up to 6 new files)',
  'edit.filesHelp': 'Images and MP4, WebM, MOV, M4V or OGV videos; max 100 MB each.', 'edit.saving': 'Saving…', 'edit.save': 'Save changes',

  'nearby.needLogin': 'Sign in to see nearby fires', 'nearby.needLoginText': 'Choose your alert location and radius in Profile & settings.',
  'nearby.eyebrow': 'LOCAL AWARENESS', 'nearby.title': 'Nearby fires',
  'nearby.lead': 'Incidents inside your saved residential alert areas or within your selected point-based alert radius.',
  'nearby.configure': 'Configure alert area', 'nearby.none': 'No nearby reports found',
  'nearby.noneText': 'Make sure you have saved an alert location in settings. Nearby reports need coordinates.', 'nearby.choose': 'Choose on map',

  'help.eyebrow': 'HELP & SAFETY', 'help.title': 'Report responsibly',
  'help.lead': 'FireWatch helps share information; it does not replace emergency services.',
  'help.h1': 'If you see a possible fire',
  'help.l1': 'Move to a safe location and do not approach the fire.',
  'help.l2': 'Contact local emergency services when there is immediate danger.',
  'help.l3': 'Give a clear description and location if you can do so safely.',
  'help.l4': 'Do not post unverified claims as confirmed facts; authority verification is shown separately.',
  'help.l5': 'Never risk your safety to take a photo or video.',
  'help.h2': 'How reports work',
  'help.p2': 'Community reports are published immediately. An authority officer may later review the report, change its incident status, and mark information as official.',

  'prof.needLogin': 'Log in to manage your settings.', 'prof.eyebrow': 'ACCOUNT', 'prof.title': 'Profile & settings',
  'prof.lead': 'Manage your account, choose notification types, and set the area where you want to receive nearby-fire alerts.',
  'prof.tabProfile': 'Profile & security', 'prof.tabNotif': 'Notifications', 'prof.tabAlert': 'Alert area',
  'prof.firstName': 'First name', 'prof.lastName': 'Last name', 'prof.email': 'Email address',
  'prof.photo': 'Upload profile picture', 'prof.photoHelp': 'Choose an image from your device (maximum 10 MB).', 'prof.uploading': 'Uploading…',
  'prof.photoAlt': 'Profile',
  'prof.changePw': 'Change password', 'prof.pwHelp': 'Leave these fields empty if you do not want to change your password.',
  'prof.curPw': 'Current password', 'prof.newPw': 'New password', 'prof.confirmPw': 'Confirm new password',
  'prof.notifTitle': 'Email notification preferences',
  'prof.notifHelp': 'FireWatch sends email alerts to the email address saved in your profile. Choose which updates you want to receive.',
  'prof.nNearby': 'Nearby fire alerts', 'prof.nAuth': 'Authority edits to my reports', 'prof.nComments': 'User comments on my reports',
  'prof.notifHelp2': 'Make sure your profile contains a valid email address. These preferences control email alerts; your in-app notification history remains available.',
  'prof.openNotif': 'Open notifications',
  'prof.areasTitle': 'My residential alert areas', 'prof.areasHelp': 'Select multiple locations where you want nearby-fire alerts. Each saved point has its own alert radius.',
  'prof.gps': 'Use my GPS location', 'prof.pickMap': 'Select multiple points on map',
  'prof.areaNameAria': 'Name residential area {n}', 'prof.areaNamePh': 'Residential area {n}', 'prof.savedPoints': '{n} saved points',
  'prof.radius': 'Radius: {n} km', 'prof.remove': 'Remove', 'prof.noPoints': 'No alert points selected yet. Add one or more points on the map.',
  'prof.defaultRadius': 'Default alert radius', 'prof.defaultRadiusHelp': 'Used for each selected point unless you set a different radius on that point.',
  'prof.alertRadius': 'Alert radius: {n} km',
  'prof.saving': 'Saving…', 'prof.saveProfile': 'Save profile', 'prof.saveNotif': 'Save notification preferences', 'prof.saveAlert': 'Save alert area',
  'prof.errImage': 'Choose an image file.', 'prof.errImageSize': 'Profile images must be 10 MB or smaller.', 'prof.photoOk': 'Profile picture uploaded.',
  'prof.errGeoDenied': 'Location permission was denied.',
  'prof.errPwAll': 'Fill in all three password fields to change your password.', 'prof.errPwMatch': 'New password and confirmation do not match.',
  'prof.errPwLen': 'Use at least 8 characters for the new password.', 'prof.saved': 'Your settings have been saved.',

  'role.admin': 'Administrator', 'role.officer': 'Authority Officer', 'role.user': 'User',

  'acc.required': 'Authority officer access required', 'acc.eyebrow': 'ACCOUNT DASHBOARD', 'acc.title': 'Account overview',
  'acc.leadAdmin': 'Monitor accounts, manage account access, and change account roles.',
  'acc.leadOfficer': 'Monitor registered accounts, review posting history, and suspend or ban accounts that violate the rules. Administrator accounts and role changes are restricted.',
  'acc.search': 'Search accounts', 'acc.searchPh': 'Search by username, email, role or account ID…', 'acc.searchAria': 'Search accounts by username, email, role or account ID',
  'acc.loading': 'Loading accounts…', 'acc.showing': 'Showing {n} of {total} accounts', 'acc.clearSearch': 'Clear search',
  'acc.none': 'No accounts to display.', 'acc.noMatch': 'No accounts match “{q}”. Try another username, email or role.',
  'acc.noEmail': 'No email', 'acc.posts': '{n} published reports', 'acc.joined': 'Joined {date}', 'acc.history': 'View posting history',
  'acc.suspendedUntil': 'Suspended until {date}', 'acc.banned': 'Banned / disabled', 'acc.modNote': 'Moderation note:',
  'acc.role': 'Account role', 'acc.saveRole': 'Save role', 'acc.hours': 'Suspension duration (hours)', 'acc.noteLabel': 'Moderation note',
  'acc.notePh': 'Explain why this account is being suspended or banned.', 'acc.noteHelp': 'A note is required for suspension and ban.',
  'acc.working': 'Working…', 'acc.suspend': 'Suspend account', 'acc.ban': 'Ban account', 'acc.restore': 'Restore account',
  'acc.self': 'You cannot suspend or ban your own account.', 'acc.adminOnly': 'Only an administrator can moderate another administrator account.',
  'acc.confirmBan': 'Permanently ban {name}? They will not be able to sign in until restored.',
  'acc.okSuspend': '{name} has been suspended.', 'acc.okBan': '{name} has been banned.', 'acc.okRestore': '{name}’s account has been restored.', 'acc.okRole': '{name}’s role has been updated.',
  'acc.errLoad': 'Could not load accounts.', 'acc.errAction': 'The account action failed.', 'acc.adminBadge': 'Administrator',

  'nf.title': 'Page not found', 'nf.back': 'Return home',

  'map.eyebrow': 'GEOGRAPHIC OVERVIEW',
  'map.titleArea': 'Select affected-area points', 'map.titlePoints': 'Select multiple alert points', 'map.titlePoint': 'Choose an alert point', 'map.title': 'Incident map',
  'map.leadArea': 'Click at least three points around the affected fire area, then confirm.',
  'map.leadPoints': 'Click the map once for each place where you want alerts. Each point becomes a separate alert location.',
  'map.lead': 'Select a location on the map or explore published fire reports.',
  'map.center': 'Center on me', 'map.undo': 'Undo', 'map.confirm': 'Confirm ({n})',
  'map.errGeo': 'Geolocation is not supported.', 'map.errDenied': 'Location permission denied.',
  'map.popupArea': 'Affected-area point {n}', 'map.popupAlert': 'Alert location {n}',
  'map.viewReport': 'View report', 'map.viewArea': 'View affected area',
  'map.sideSelect': 'POINT SELECTION', 'map.sideMapped': 'MAPPED REPORTS', 'map.selectedPoints': 'selected points', 'map.incidents': 'incidents',
  'map.areaHelp': 'At least three points form the report area boundary.', 'map.pointHelp': 'Each selected point is saved as a separate alert location.',
  'map.boundary': 'Boundary', 'map.alertPoint': 'Alert point', 'map.removeAria': 'Remove selected point {n}',
  'map.mappedHelp': 'Reports with coordinates appear as markers. Saved report areas appear as shaded polygons.',
  'map.none': 'No geolocated reports yet.', 'map.defaultAlertName': 'Alert point {n}',

  'status.reported': 'Reported', 'status.under_review': 'Under review', 'status.being_handled': 'Being handled',
  'status.contained': 'Contained', 'status.resolved': 'Resolved', 'status.false_report': 'False report', 'status.rejected': 'Rejected',
  'cat.forest_fire': 'Forest fire', 'cat.smoke': 'Smoke', 'cat.controlled_burn': 'Controlled burn', 'cat.other': 'Other',
  'sev.low': 'Low', 'sev.moderate': 'Moderate', 'sev.high': 'High', 'sev.severe': 'Severe', 'sev.critical': 'Critical',
}

const fr = {
  'meta.title': 'FireWatch — Signalement communautaire des incendies',
  'lang.label': 'Langue',

  'brand.tag': 'Signalement communautaire des incendies',
  'nav.home': 'Accueil', 'nav.welcome': 'Bienvenue', 'nav.map': 'Carte', 'nav.submit': 'Signaler',
  'nav.notifications': 'Notifications', 'nav.history': 'Mon historique', 'nav.settings': 'Paramètres', 'nav.help': 'Aide',
  'nav.reports': 'Tableau des signalements', 'nav.accounts': 'Tableau des comptes',
  'nav.toggle': 'Afficher/masquer le menu', 'nav.mainAria': 'Navigation principale', 'nav.authAria': 'Navigation des autorités', 'nav.switchAria': 'Changer de navigation',
  'nav.user': 'Utilisateur', 'nav.authority': 'Autorité',
  'acct.logout': 'Se déconnecter', 'acct.login': 'Se connecter', 'acct.create': 'Créer un compte',
  'footer.tag': 'Signalez avec responsabilité. Restez en sécurité.', 'footer.help': 'Aide et sécurité',

  'media.preview': 'Aperçu des fichiers sélectionnés', 'media.remove': 'Retirer {name}',

  'home.eyebrow': 'VIGILANCE COMMUNAUTAIRE CONTRE LES INCENDIES', 'home.h1a': 'Vous voyez de la fumée ?', 'home.h1b': 'Donnez l’alerte.',
  'home.lead': 'Aidez votre communauté à réagir plus vite. Signalez un possible incendie, consultez la carte et suivez les mises à jour au même endroit.',
  'home.reportBtn': 'Signaler un incident', 'home.mapBtn': 'Ouvrir la carte en direct',
  'home.note': 'Les signalements apparaissent immédiatement. Les autorités pourront les vérifier et les mettre à jour ensuite.',
  'home.newReport': 'Nouveau signalement', 'home.justNow': 'À l’instant', 'home.incidentMap': 'Carte des incidents', 'home.live': 'En direct',
  'home.caption': 'COMMUNAUTÉ · VIGILANCE · ACTION',
  'home.feedEyebrow': 'FIL PUBLIC', 'home.recent': 'Signalements récents', 'home.recentSub': 'Signalements de la communauté et mises à jour officielles.',
  'home.explore': 'Explorer la carte', 'home.errorSuffix': ' — vérifiez que la passerelle API de FireWatch est démarrée.',
  'home.loading': 'Chargement des signalements…', 'home.emptyTitle': 'Aucun signalement pour l’instant',
  'home.emptyText': 'Dès qu’un signalement sera envoyé, il apparaîtra ici immédiatement.', 'home.emptyBtn': 'Envoyer le premier signalement',

  'card.attachment': 'Pièce jointe du signalement', 'card.placeholder': 'SIGNALEMENT FIREWATCH', 'card.member': 'Membre de la communauté',
  'card.admin': 'Administrateur vérifié', 'card.authority': 'Autorité vérifiée', 'card.official': 'Officiel', 'card.noted': 'Annoté',
  'card.noLoc': 'Lieu non renseigné', 'card.comments': 'Commentaires : {n}', 'card.up': 'Pouce levé', 'card.down': 'Pouce baissé',
  'card.unknown': 'inconnu',

  'welcome.eyebrow': 'SIGNALEMENT DES FEUX DE FORÊT ET VIGILANCE COMMUNAUTAIRE', 'welcome.h1a': 'Soyez alerté plus tôt.', 'welcome.h1b': 'Restez en sécurité.',
  'welcome.lead': 'FireWatch permet aux communautés de partager des signalements d’incendie, d’explorer les incidents sur une carte et de recevoir des alertes selon leur localisation, tandis que les autorités apportent vérification et informations d’intervention.',
  'welcome.openFeed': 'Ouvrir le fil des signalements', 'welcome.reportBtn': 'Signaler un incident', 'welcome.createBtn': 'Créer un compte',
  'welcome.login': 'Se connecter', 'welcome.explore': 'Explorer les signalements publics ↗',
  'welcome.f1t': 'Explorer les incidents', 'welcome.f1p': 'Parcourez les signalements publics et localisez les incidents sur une carte interactive.',
  'welcome.f2t': 'Alertes pertinentes', 'welcome.f2p': 'Choisissez une ou plusieurs zones de résidence pour recevoir les alertes d’incendies à proximité.',
  'welcome.f3t': 'Vérification claire', 'welcome.f3p': 'Les signalements de la communauté apparaissent immédiatement ; la vérification officielle est indiquée séparément.',
  'welcome.safetyB': 'La sécurité d’abord', 'welcome.safetyT': 'Ne vous approchez jamais d’un feu pour recueillir des informations. Contactez les secours en cas de danger immédiat.',
  'welcome.safetyLink': 'Lire les consignes de sécurité',

  'auth.artEyebrow': 'VOTRE COMMUNAUTÉ COMPTE', 'auth.artH1': 'Des communautés préparées sont des communautés plus sûres.',
  'auth.artP': 'Partagez ce que vous voyez, suivez les signalements et aidez à faire circuler une information fiable.',
  'auth.eyebrow': 'COMPTE FIREWATCH', 'auth.welcomeBack': 'Bon retour', 'auth.createTitle': 'Créez votre compte',
  'auth.loginSub': 'Connectez-vous pour gérer vos signalements et notifications.', 'auth.registerSub': 'Rejoignez le réseau de vigilance incendie de votre communauté.',
  'auth.username': 'Nom d’utilisateur', 'auth.email': 'E-mail', 'auth.password': 'Mot de passe', 'auth.wait': 'Veuillez patienter…',
  'auth.newHere': 'Nouveau sur FireWatch ?', 'auth.already': 'Déjà inscrit ?',
  'auth.authorityNote': 'L’accès « autorité » est attribué par un administrateur ; il ne peut pas être choisi ici.',

  'submit.eyebrow': 'SIGNALEMENT COMMUNAUTAIRE', 'submit.title': 'Signaler un possible incendie',
  'submit.lead': 'Donnez les informations les plus claires possible. Ne vous approchez pas d’un feu pour prendre des photos ou recueillir des détails.',
  'submit.reportTitle': 'Titre du signalement', 'submit.titlePh': 'ex. : Fumée visible près de la route forestière',
  'submit.description': 'Description', 'submit.descPh': 'Qu’avez-vous vu ? Indiquez les repères proches si possible.',
  'submit.category': 'Catégorie', 'submit.locDesc': 'Description du lieu', 'submit.locPh': 'Village, route, repère…',
  'submit.geo': 'Localisation géographique', 'submit.geoHelp': 'Facultatif, mais utile pour placer le signalement sur la carte.',
  'submit.useLoc': 'Utiliser ma position', 'submit.lat': 'Latitude', 'submit.lng': 'Longitude',
  'submit.area': 'Zone du signalement (facultatif)',
  'submit.areaHelp': 'Sélectionnez plusieurs points sur la carte autour de la zone touchée. Cela est distinct de vos zones d’alerte résidentielles enregistrées.',
  'submit.areaSelected': 'Zone de signalement sélectionnée', 'submit.areaPoints': '{name} · {n} points sélectionnés', 'submit.areaNone': 'Aucun contour de zone sélectionné.',
  'submit.areaSelect': 'Sélectionner les points de la zone', 'submit.areaClear': 'Effacer la zone',
  'submit.files': 'Photos et vidéos', 'submit.filesOpt': '(facultatif, jusqu’à 6 fichiers)',
  'submit.filesHelp': 'Images et vidéos MP4, WebM, MOV, M4V ou OGV ; 100 Mo maximum chacune. Ne vous approchez jamais d’un feu pour le filmer.',
  'submit.notice': 'Votre signalement est publié immédiatement et pourra être examiné plus tard par un agent des autorités.',
  'submit.sending': 'Envoi…', 'submit.publish': 'Publier le signalement', 'submit.needLogin': 'Vous devez vous connecter pour envoyer un signalement.',
  'submit.errGeoSupport': 'La géolocalisation n’est pas prise en charge par ce navigateur.',
  'submit.errGeoDenied': 'L’autorisation de localisation a été refusée. Vous pouvez saisir les coordonnées manuellement.',
  'submit.errLogin': 'Veuillez vous connecter ou créer un compte avant d’envoyer un signalement.',
  'submit.errMax6': 'Choisissez six fichiers au maximum.', 'submit.errSize': 'Chaque image ou vidéo doit faire 100 Mo ou moins.',
  'submit.areaDefaultName': 'Zone d’incendie signalée',

  'detail.confirmDelete': 'Supprimer définitivement ce signalement ?', 'detail.loading': 'Chargement du signalement…',
  'detail.back': '← Retour aux signalements', 'detail.video': 'Vidéo de l’incident', 'detail.image': 'Pièce jointe de l’incident',
  'detail.officialInfo': 'Information officielle', 'detail.useful': 'Ce signalement vous a-t-il été utile ?', 'detail.like': 'J’aime', 'detail.dislike': 'Je n’aime pas',
  'detail.edit': 'Modifier le signalement', 'detail.delete': 'Supprimer le signalement', 'detail.noLoc': 'Lieu non précisé',
  'detail.discussion': 'Discussion', 'detail.loginToJoin': 'Connectez-vous pour participer à la discussion.', 'detail.authNote': 'Note des autorités',
  'detail.addComment': 'Ajouter un commentaire', 'detail.commentPh': 'Partagez des informations utiles…', 'detail.post': 'Publier le commentaire',
  'detail.sideEyebrow': 'INFORMATIONS SUR LE SIGNALEMENT', 'detail.sideTitle': 'Détails de l’incident',
  'detail.category': 'Catégorie', 'detail.areaReported': 'Zone touchée signalée', 'detail.boundary': 'Contour enregistré · {n} points',
  'detail.status': 'Statut actuel', 'detail.verification': 'Vérification', 'detail.official': 'Officiel',
  'detail.community': 'Signalement communautaire / pas encore officiel', 'detail.severity': 'Gravité',
  'detail.estArea': 'Superficie touchée estimée', 'detail.hectares': '{n} hectares', 'detail.spread': 'Direction de propagation',
  'detail.containment': 'Progression du confinement', 'detail.reference': 'Référence de l’incident', 'detail.authUpdate': 'Dernière mise à jour des autorités',
  'detail.tags': 'Étiquettes de l’incident', 'detail.viewMap': 'Voir sur la carte',

  'history.needLogin': 'Connectez-vous pour voir votre historique', 'history.eyebrow': 'VOTRE ACTIVITÉ', 'history.title': 'Historique des signalements',
  'history.lead': 'Les signalements que vous avez envoyés à FireWatch.', 'history.empty': 'Vous n’avez encore envoyé aucun signalement.',

  'notif.needLogin': 'Connectez-vous pour voir vos notifications', 'notif.eyebrow': 'MISES À JOUR', 'notif.title': 'Notifications',
  'notif.lead': 'Alertes d’incendies à proximité, modifications des autorités et commentaires sur vos signalements. Cette liste s’actualise automatiquement.',
  'notif.manage': 'Gérer les préférences de notification ↗',
  'notif.tabAll': 'Toutes', 'notif.tabNearby': 'Alertes à proximité', 'notif.tabOfficial': 'Mises à jour officielles', 'notif.tabReports': 'Mes signalements',
  'notif.viewReport': 'Voir le signalement ↗', 'notif.markRead': 'Marquer comme lu',
  'notif.emptyNearby': 'Aucune alerte d’incendie à proximité pour l’instant. Vérifiez votre zone et votre rayon d’alerte dans les paramètres.',
  'notif.emptyOther': 'Aucune notification dans cette catégorie pour l’instant.',

  'auth.accessTitle': 'Accès réservé aux autorités', 'auth.adminTitle': 'Accès administrateur requis',
  'auth.adminText': 'Ce tableau de bord est réservé aux comptes administrateurs.',
  'dash.eyebrow': 'ESPACE ADMINISTRATEUR / AUTORITÉS', 'dash.manage': 'Gérer le signalement n° {id}', 'dash.title': 'Tableau des signalements',
  'dash.lead': 'Suivez les signalements reçus, modifiez leurs détails, mettez à jour leur statut et supprimez-les si nécessaire.',
  'dash.total': 'Total des signalements', 'dash.officialReports': 'Signalements officiels', 'dash.underReview': 'En cours d’examen', 'dash.resolved': 'Résolus',
  'dash.reports': 'Signalements', 'dash.reportsSub': 'Examinez les signalements et apportez les corrections ou mises à jour de statut nécessaires.',
  'dash.search': 'Rechercher un titre ou un lieu', 'dash.searchPh': 'Rechercher des signalements…', 'dash.date': 'Date',
  'dash.allCats': 'Toutes les catégories', 'dash.verification': 'Vérification', 'dash.allReports': 'Tous les signalements', 'dash.onlyOfficial': 'Officiels', 'dash.notOfficial': 'Non officiels',
  'dash.incidentStatus': 'Statut de l’incident', 'dash.allStatuses': 'Tous les statuts', 'dash.clear': 'Effacer les filtres',
  'dash.submitted': 'Envoyé le {date} · {author}', 'dash.anonymous': 'Anonyme', 'dash.editLink': 'Modifier le signalement ↗', 'dash.publicView': 'Vue publique ↗',
  'dash.officialToggle': 'Vérification officielle', 'dash.save': 'Enregistrer la mise à jour',
  'dash.noMatch': 'Aucun signalement ne correspond à ces filtres.', 'dash.noneYet': 'Aucun signalement n’a encore été envoyé.',
  'dash.confirmDelete': 'Supprimer le signalement « {title} » ? Cette action est irréversible.', 'dash.deleted': 'Signalement supprimé.',
  'dash.saved': 'Détails de l’incident enregistrés pour « {title} ».',
  'dash.noteLabel': 'Note des autorités', 'dash.notePh': 'Écrivez une note pour ce signalement…', 'dash.addNote': 'Ajouter une note', 'dash.noteAdded': 'Note ajoutée à « {title} ».',

  'edit.needLogin': 'Connectez-vous pour modifier un signalement', 'edit.eyebrow': 'VOTRE SIGNALEMENT', 'edit.title': 'Modifier le signalement',
  'edit.lead': 'Seul l’auteur du signalement ou un agent des autorités peut le modifier.', 'edit.fieldTitle': 'Titre',
  'edit.addFiles': 'Ajouter des photos ou des vidéos', 'edit.addFilesOpt': '(facultatif, jusqu’à 6 nouveaux fichiers)',
  'edit.filesHelp': 'Images et vidéos MP4, WebM, MOV, M4V ou OGV ; 100 Mo maximum chacune.', 'edit.saving': 'Enregistrement…', 'edit.save': 'Enregistrer les modifications',

  'nearby.needLogin': 'Connectez-vous pour voir les incendies à proximité', 'nearby.needLoginText': 'Choisissez votre zone et votre rayon d’alerte dans Profil et paramètres.',
  'nearby.eyebrow': 'VIGILANCE LOCALE', 'nearby.title': 'Incendies à proximité',
  'nearby.lead': 'Incidents situés dans vos zones d’alerte résidentielles enregistrées ou dans le rayon d’alerte de vos points sélectionnés.',
  'nearby.configure': 'Configurer la zone d’alerte', 'nearby.none': 'Aucun signalement à proximité',
  'nearby.noneText': 'Vérifiez que vous avez enregistré une zone d’alerte dans les paramètres. Les signalements à proximité nécessitent des coordonnées.', 'nearby.choose': 'Choisir sur la carte',

  'help.eyebrow': 'AIDE ET SÉCURITÉ', 'help.title': 'Signalez avec responsabilité',
  'help.lead': 'FireWatch aide à partager l’information ; il ne remplace pas les services de secours.',
  'help.h1': 'Si vous voyez un possible incendie',
  'help.l1': 'Mettez-vous en sécurité et ne vous approchez pas du feu.',
  'help.l2': 'Contactez les secours locaux en cas de danger immédiat.',
  'help.l3': 'Donnez une description et un lieu clairs si vous pouvez le faire en toute sécurité.',
  'help.l4': 'Ne présentez pas des affirmations non vérifiées comme des faits confirmés ; la vérification officielle est indiquée séparément.',
  'help.l5': 'Ne mettez jamais votre sécurité en danger pour prendre une photo ou une vidéo.',
  'help.h2': 'Comment fonctionnent les signalements',
  'help.p2': 'Les signalements de la communauté sont publiés immédiatement. Un agent des autorités peut ensuite les examiner, modifier le statut de l’incident et marquer l’information comme officielle.',

  'prof.needLogin': 'Connectez-vous pour gérer vos paramètres.', 'prof.eyebrow': 'COMPTE', 'prof.title': 'Profil et paramètres',
  'prof.lead': 'Gérez votre compte, choisissez les types de notifications et définissez la zone où vous souhaitez recevoir les alertes d’incendies à proximité.',
  'prof.tabProfile': 'Profil et sécurité', 'prof.tabNotif': 'Notifications', 'prof.tabAlert': 'Zone d’alerte',
  'prof.firstName': 'Prénom', 'prof.lastName': 'Nom', 'prof.email': 'Adresse e-mail',
  'prof.photo': 'Téléverser une photo de profil', 'prof.photoHelp': 'Choisissez une image depuis votre appareil (10 Mo maximum).', 'prof.uploading': 'Téléversement…',
  'prof.photoAlt': 'Profil',
  'prof.changePw': 'Changer le mot de passe', 'prof.pwHelp': 'Laissez ces champs vides si vous ne souhaitez pas changer votre mot de passe.',
  'prof.curPw': 'Mot de passe actuel', 'prof.newPw': 'Nouveau mot de passe', 'prof.confirmPw': 'Confirmer le nouveau mot de passe',
  'prof.notifTitle': 'Préférences de notification par e-mail',
  'prof.notifHelp': 'FireWatch envoie des alertes à l’adresse e-mail enregistrée dans votre profil. Choisissez les mises à jour que vous souhaitez recevoir.',
  'prof.nNearby': 'Alertes d’incendies à proximité', 'prof.nAuth': 'Modifications des autorités sur mes signalements', 'prof.nComments': 'Commentaires d’utilisateurs sur mes signalements',
  'prof.notifHelp2': 'Assurez-vous que votre profil contient une adresse e-mail valide. Ces préférences concernent les alertes par e-mail ; l’historique de vos notifications dans l’application reste disponible.',
  'prof.openNotif': 'Ouvrir les notifications',
  'prof.areasTitle': 'Mes zones d’alerte résidentielles', 'prof.areasHelp': 'Sélectionnez plusieurs lieux pour lesquels vous souhaitez recevoir des alertes. Chaque point enregistré a son propre rayon d’alerte.',
  'prof.gps': 'Utiliser ma position GPS', 'prof.pickMap': 'Sélectionner plusieurs points sur la carte',
  'prof.areaNameAria': 'Nom de la zone résidentielle {n}', 'prof.areaNamePh': 'Zone résidentielle {n}', 'prof.savedPoints': '{n} points enregistrés',
  'prof.radius': 'Rayon : {n} km', 'prof.remove': 'Supprimer', 'prof.noPoints': 'Aucun point d’alerte sélectionné. Ajoutez un ou plusieurs points sur la carte.',
  'prof.defaultRadius': 'Rayon d’alerte par défaut', 'prof.defaultRadiusHelp': 'Appliqué à chaque point sélectionné, sauf si vous définissez un rayon différent pour ce point.',
  'prof.alertRadius': 'Rayon d’alerte : {n} km',
  'prof.saving': 'Enregistrement…', 'prof.saveProfile': 'Enregistrer le profil', 'prof.saveNotif': 'Enregistrer les préférences de notification', 'prof.saveAlert': 'Enregistrer la zone d’alerte',
  'prof.errImage': 'Choisissez un fichier image.', 'prof.errImageSize': 'Les photos de profil doivent faire 10 Mo ou moins.', 'prof.photoOk': 'Photo de profil téléversée.',
  'prof.errGeoDenied': 'L’autorisation de localisation a été refusée.',
  'prof.errPwAll': 'Remplissez les trois champs de mot de passe pour le changer.', 'prof.errPwMatch': 'Le nouveau mot de passe et sa confirmation ne correspondent pas.',
  'prof.errPwLen': 'Utilisez au moins 8 caractères pour le nouveau mot de passe.', 'prof.saved': 'Vos paramètres ont été enregistrés.',

  'role.admin': 'Administrateur', 'role.officer': 'Agent des autorités', 'role.user': 'Utilisateur',

  'acc.required': 'Accès réservé aux agents des autorités', 'acc.eyebrow': 'TABLEAU DES COMPTES', 'acc.title': 'Vue d’ensemble des comptes',
  'acc.leadAdmin': 'Surveillez les comptes, gérez leur accès et modifiez leurs rôles.',
  'acc.leadOfficer': 'Surveillez les comptes inscrits, consultez l’historique des publications et suspendez ou bannissez les comptes qui enfreignent les règles. Les comptes administrateurs et les changements de rôle sont réservés.',
  'acc.search': 'Rechercher des comptes', 'acc.searchPh': 'Rechercher par nom d’utilisateur, e-mail, rôle ou identifiant…', 'acc.searchAria': 'Rechercher des comptes par nom d’utilisateur, e-mail, rôle ou identifiant',
  'acc.loading': 'Chargement des comptes…', 'acc.showing': 'Affichage de {n} sur {total} comptes', 'acc.clearSearch': 'Effacer la recherche',
  'acc.none': 'Aucun compte à afficher.', 'acc.noMatch': 'Aucun compte ne correspond à « {q} ». Essayez un autre nom d’utilisateur, e-mail ou rôle.',
  'acc.noEmail': 'Pas d’e-mail', 'acc.posts': 'Signalements publiés : {n}', 'acc.joined': 'Inscrit le {date}', 'acc.history': 'Voir l’historique des publications',
  'acc.suspendedUntil': 'Suspendu jusqu’au {date}', 'acc.banned': 'Banni / désactivé', 'acc.modNote': 'Note de modération :',
  'acc.role': 'Rôle du compte', 'acc.saveRole': 'Enregistrer le rôle', 'acc.hours': 'Durée de suspension (heures)', 'acc.noteLabel': 'Note de modération',
  'acc.notePh': 'Expliquez pourquoi ce compte est suspendu ou banni.', 'acc.noteHelp': 'Une note est obligatoire pour une suspension ou un bannissement.',
  'acc.working': 'En cours…', 'acc.suspend': 'Suspendre le compte', 'acc.ban': 'Bannir le compte', 'acc.restore': 'Rétablir le compte',
  'acc.self': 'Vous ne pouvez pas suspendre ou bannir votre propre compte.', 'acc.adminOnly': 'Seul un administrateur peut modérer un autre compte administrateur.',
  'acc.confirmBan': 'Bannir définitivement {name} ? Cette personne ne pourra plus se connecter tant que son compte n’est pas rétabli.',
  'acc.okSuspend': '{name} a été suspendu.', 'acc.okBan': '{name} a été banni.', 'acc.okRestore': 'Le compte de {name} a été rétabli.', 'acc.okRole': 'Le rôle de {name} a été mis à jour.',
  'acc.errLoad': 'Impossible de charger les comptes.', 'acc.errAction': 'L’action sur le compte a échoué.', 'acc.adminBadge': 'Administrateur',

  'nf.title': 'Page introuvable', 'nf.back': 'Retour à l’accueil',

  'map.eyebrow': 'VUE GÉOGRAPHIQUE',
  'map.titleArea': 'Sélectionner les points de la zone touchée', 'map.titlePoints': 'Sélectionner plusieurs points d’alerte', 'map.titlePoint': 'Choisir un point d’alerte', 'map.title': 'Carte des incidents',
  'map.leadArea': 'Cliquez sur au moins trois points autour de la zone d’incendie touchée, puis confirmez.',
  'map.leadPoints': 'Cliquez une fois sur la carte pour chaque lieu où vous souhaitez des alertes. Chaque point devient une zone d’alerte distincte.',
  'map.lead': 'Sélectionnez un lieu sur la carte ou explorez les signalements d’incendie publiés.',
  'map.center': 'Me centrer', 'map.undo': 'Annuler', 'map.confirm': 'Confirmer ({n})',
  'map.errGeo': 'La géolocalisation n’est pas prise en charge.', 'map.errDenied': 'Autorisation de localisation refusée.',
  'map.popupArea': 'Point de la zone touchée {n}', 'map.popupAlert': 'Lieu d’alerte {n}',
  'map.viewReport': 'Voir le signalement', 'map.viewArea': 'Voir la zone touchée',
  'map.sideSelect': 'SÉLECTION DE POINTS', 'map.sideMapped': 'SIGNALEMENTS SUR LA CARTE', 'map.selectedPoints': 'points sélectionnés', 'map.incidents': 'incidents',
  'map.areaHelp': 'Au moins trois points forment le contour de la zone du signalement.', 'map.pointHelp': 'Chaque point sélectionné est enregistré comme un lieu d’alerte distinct.',
  'map.boundary': 'Contour', 'map.alertPoint': 'Point d’alerte', 'map.removeAria': 'Retirer le point sélectionné {n}',
  'map.mappedHelp': 'Les signalements avec coordonnées apparaissent sous forme de repères. Les zones enregistrées apparaissent sous forme de polygones colorés.',
  'map.none': 'Aucun signalement géolocalisé pour l’instant.', 'map.defaultAlertName': 'Point d’alerte {n}',

  'status.reported': 'Signalé', 'status.under_review': 'En cours d’examen', 'status.being_handled': 'En cours de traitement',
  'status.contained': 'Maîtrisé', 'status.resolved': 'Résolu', 'status.false_report': 'Fausse alerte', 'status.rejected': 'Rejeté',
  'cat.forest_fire': 'Feu de forêt', 'cat.smoke': 'Fumée', 'cat.controlled_burn': 'Brûlage contrôlé', 'cat.other': 'Autre',
  'sev.low': 'Faible', 'sev.moderate': 'Modérée', 'sev.high': 'Élevée', 'sev.severe': 'Sévère', 'sev.critical': 'Critique',
}

const ar = {
  'meta.title': 'FireWatch — الإبلاغ المجتمعي عن الحرائق',
  'lang.label': 'اللغة',

  'brand.tag': 'الإبلاغ المجتمعي عن الحرائق',
  'nav.home': 'الرئيسية', 'nav.welcome': 'مرحبًا', 'nav.map': 'الخريطة', 'nav.submit': 'إرسال بلاغ',
  'nav.notifications': 'الإشعارات', 'nav.history': 'سجلّي', 'nav.settings': 'الإعدادات', 'nav.help': 'المساعدة',
  'nav.reports': 'لوحة البلاغات', 'nav.accounts': 'لوحة الحسابات',
  'nav.toggle': 'تبديل القائمة', 'nav.mainAria': 'التنقل الرئيسي', 'nav.authAria': 'تنقل السلطات', 'nav.switchAria': 'تبديل التنقل',
  'nav.user': 'مستخدم', 'nav.authority': 'سلطات',
  'acct.logout': 'تسجيل الخروج', 'acct.login': 'تسجيل الدخول', 'acct.create': 'إنشاء حساب',
  'footer.tag': 'أبلغ بمسؤولية. ابقَ في أمان.', 'footer.help': 'المساعدة والسلامة',

  'media.preview': 'معاينة الملفات المحددة', 'media.remove': 'إزالة {name}',

  'home.eyebrow': 'الوعي المجتمعي بالحرائق', 'home.h1a': 'رأيت دخانًا؟', 'home.h1b': 'أرسل إشارة.',
  'home.lead': 'ساعد مجتمعك على الاستجابة بشكل أسرع. أبلغ عن حريق محتمل، وتحقق من الخريطة، وتابع تحديثات الحوادث في مكان واحد.',
  'home.reportBtn': 'الإبلاغ عن حادث', 'home.mapBtn': 'فتح الخريطة المباشرة',
  'home.note': 'تظهر البلاغات فورًا. ويمكن للسلطات التحقق منها وتحديثها لاحقًا.',
  'home.newReport': 'بلاغ جديد', 'home.justNow': 'الآن', 'home.incidentMap': 'خريطة الحوادث', 'home.live': 'مباشر',
  'home.caption': 'المجتمع · الوعي · الإجراء',
  'home.feedEyebrow': 'الخلاصة العامة', 'home.recent': 'أحدث البلاغات', 'home.recentSub': 'بلاغات المجتمع والتحديثات الرسمية.',
  'home.explore': 'استكشاف الخريطة', 'home.errorSuffix': ' — تأكد من أن بوابة واجهة FireWatch تعمل.',
  'home.loading': 'جارٍ تحميل البلاغات…', 'home.emptyTitle': 'لا توجد بلاغات بعد',
  'home.emptyText': 'عند إرسال بلاغ، سيظهر هنا فورًا.', 'home.emptyBtn': 'أرسل أول بلاغ',

  'card.attachment': 'مرفق البلاغ', 'card.placeholder': 'بلاغ FIREWATCH', 'card.member': 'عضو في المجتمع',
  'card.admin': 'مدير موثّق', 'card.authority': 'جهة رسمية موثّقة', 'card.official': 'رسمي', 'card.noted': 'عليه ملاحظة',
  'card.noLoc': 'الموقع غير متوفر', 'card.comments': 'التعليقات: {n}', 'card.up': 'إعجاب', 'card.down': 'عدم إعجاب',
  'card.unknown': 'غير معروف',

  'welcome.eyebrow': 'الإبلاغ عن حرائق الغابات والوعي المجتمعي', 'welcome.h1a': 'اعرف مبكرًا.', 'welcome.h1b': 'كن أكثر أمانًا.',
  'welcome.lead': 'يساعد FireWatch المجتمعات على مشاركة بلاغات الحرائق، واستكشاف الحوادث على الخريطة، وتلقي تحديثات حسب الموقع، بينما توفّر السلطات التحقق ومعلومات الاستجابة.',
  'welcome.openFeed': 'فتح خلاصة البلاغات', 'welcome.reportBtn': 'الإبلاغ عن حادث', 'welcome.createBtn': 'إنشاء حساب',
  'welcome.login': 'تسجيل الدخول', 'welcome.explore': 'استكشف البلاغات العامة ↖',
  'welcome.f1t': 'استكشاف الحوادث', 'welcome.f1p': 'تصفّح البلاغات العامة وحدّد مواقع الحوادث على خريطة تفاعلية.',
  'welcome.f2t': 'تنبيهات ذات صلة', 'welcome.f2p': 'اختر منطقة سكنية أو أكثر لتلقي إشعارات الحرائق القريبة.',
  'welcome.f3t': 'تحقق واضح', 'welcome.f3p': 'تظهر بلاغات المجتمع فورًا، ويُعرض التحقق الرسمي بشكل منفصل.',
  'welcome.safetyB': 'السلامة أولًا', 'welcome.safetyT': 'لا تقترب أبدًا من حريق لجمع المعلومات. اتصل بخدمات الطوارئ عند وجود خطر مباشر.',
  'welcome.safetyLink': 'اقرأ إرشادات السلامة',

  'auth.artEyebrow': 'مجتمعك يهمّنا', 'auth.artH1': 'المجتمعات المستعدة هي مجتمعات أكثر أمانًا.',
  'auth.artP': 'شارك ما تراه، وتابع البلاغات، وساهم في نشر معلومات موثوقة.',
  'auth.eyebrow': 'حساب FIREWATCH', 'auth.welcomeBack': 'مرحبًا بعودتك', 'auth.createTitle': 'أنشئ حسابك',
  'auth.loginSub': 'سجّل الدخول لإدارة البلاغات والإشعارات.', 'auth.registerSub': 'انضم إلى شبكة الوعي بالحرائق في مجتمعك.',
  'auth.username': 'اسم المستخدم', 'auth.email': 'البريد الإلكتروني', 'auth.password': 'كلمة المرور', 'auth.wait': 'يرجى الانتظار…',
  'auth.newHere': 'جديد في FireWatch؟', 'auth.already': 'لديك حساب بالفعل؟',
  'auth.authorityNote': 'يتم منح صلاحية السلطات من قِبل المدير ولا يمكن اختيارها هنا.',

  'submit.eyebrow': 'الإبلاغ المجتمعي', 'submit.title': 'الإبلاغ عن حريق محتمل',
  'submit.lead': 'قدّم أوضح المعلومات الممكنة. لا تقترب من الحريق لالتقاط الصور أو جمع التفاصيل.',
  'submit.reportTitle': 'عنوان البلاغ', 'submit.titlePh': 'مثال: دخان ظاهر قرب الطريق الغابي',
  'submit.description': 'الوصف', 'submit.descPh': 'ماذا رأيت؟ اذكر المعالم القريبة إن أمكن.',
  'submit.category': 'الفئة', 'submit.locDesc': 'وصف الموقع', 'submit.locPh': 'قرية، طريق، معلم…',
  'submit.geo': 'الموقع الجغرافي', 'submit.geoHelp': 'اختياري، لكنه مفيد لوضع البلاغ على الخريطة.',
  'submit.useLoc': 'استخدام موقعي', 'submit.lat': 'خط العرض', 'submit.lng': 'خط الطول',
  'submit.area': 'منطقة البلاغ (اختياري)',
  'submit.areaHelp': 'حدّد عدة نقاط على الخريطة حول المنطقة المتضررة. وهذا منفصل عن مواقع التنبيه السكنية المحفوظة لديك.',
  'submit.areaSelected': 'منطقة البلاغ المحددة', 'submit.areaPoints': '{name} · {n} نقاط محددة', 'submit.areaNone': 'لم يتم تحديد حدود للمنطقة.',
  'submit.areaSelect': 'تحديد نقاط منطقة البلاغ', 'submit.areaClear': 'مسح المنطقة',
  'submit.files': 'الصور ومقاطع الفيديو', 'submit.filesOpt': '(اختياري، حتى 6 ملفات)',
  'submit.filesHelp': 'صور ومقاطع فيديو بصيغ MP4 أو WebM أو MOV أو M4V أو OGV؛ الحد الأقصى 100 ميغابايت لكل ملف. لا تقترب أبدًا من حريق لتصويره.',
  'submit.notice': 'يُنشر بلاغك فورًا، وقد يراجعه أحد موظفي السلطات لاحقًا.',
  'submit.sending': 'جارٍ الإرسال…', 'submit.publish': 'نشر البلاغ', 'submit.needLogin': 'يجب تسجيل الدخول لإرسال بلاغ.',
  'submit.errGeoSupport': 'المتصفح لا يدعم تحديد الموقع الجغرافي.',
  'submit.errGeoDenied': 'تم رفض إذن الموقع. يمكنك إدخال الإحداثيات يدويًا.',
  'submit.errLogin': 'يرجى تسجيل الدخول أو إنشاء حساب قبل إرسال بلاغ.',
  'submit.errMax6': 'اختر ستة ملفات على الأكثر.', 'submit.errSize': 'يجب ألا يتجاوز حجم كل صورة أو فيديو 100 ميغابايت.',
  'submit.areaDefaultName': 'منطقة الحريق المبلَّغ عنها',

  'detail.confirmDelete': 'هل تريد حذف هذا البلاغ نهائيًا؟', 'detail.loading': 'جارٍ تحميل البلاغ…',
  'detail.back': '→ العودة إلى البلاغات', 'detail.video': 'فيديو الحادث', 'detail.image': 'مرفق الحادث',
  'detail.officialInfo': 'معلومات رسمية', 'detail.useful': 'هل كان هذا البلاغ مفيدًا؟', 'detail.like': 'أعجبني', 'detail.dislike': 'لم يعجبني',
  'detail.edit': 'تعديل البلاغ', 'detail.delete': 'حذف البلاغ', 'detail.noLoc': 'الموقع غير محدد',
  'detail.discussion': 'النقاش', 'detail.loginToJoin': 'سجّل الدخول للمشاركة في النقاش.', 'detail.authNote': 'ملاحظة من السلطات',
  'detail.addComment': 'أضف تعليقًا', 'detail.commentPh': 'شارك معلومات مفيدة…', 'detail.post': 'نشر التعليق',
  'detail.sideEyebrow': 'معلومات البلاغ', 'detail.sideTitle': 'تفاصيل الحادث',
  'detail.category': 'الفئة', 'detail.areaReported': 'المنطقة المتضررة المبلَّغ عنها', 'detail.boundary': 'تم حفظ الحدود · {n} نقاط',
  'detail.status': 'الحالة الحالية', 'detail.verification': 'التحقق', 'detail.official': 'رسمي',
  'detail.community': 'بلاغ مجتمعي / غير رسمي بعد', 'detail.severity': 'الخطورة',
  'detail.estArea': 'المساحة المتضررة التقديرية', 'detail.hectares': '{n} هكتار', 'detail.spread': 'اتجاه الانتشار',
  'detail.containment': 'تقدّم الاحتواء', 'detail.reference': 'مرجع الحادث', 'detail.authUpdate': 'آخر تحديث من السلطات',
  'detail.tags': 'وسوم الحادث', 'detail.viewMap': 'عرض على الخريطة',

  'history.needLogin': 'سجّل الدخول لعرض سجلّك', 'history.eyebrow': 'نشاطك', 'history.title': 'سجل البلاغات',
  'history.lead': 'البلاغات التي أرسلتها إلى FireWatch.', 'history.empty': 'لم ترسل أي بلاغ بعد.',

  'notif.needLogin': 'سجّل الدخول لعرض الإشعارات', 'notif.eyebrow': 'التحديثات', 'notif.title': 'الإشعارات',
  'notif.lead': 'تنبيهات الحرائق القريبة، وتعديلات السلطات، والتعليقات على بلاغاتك. تتحدث هذه القائمة تلقائيًا.',
  'notif.manage': 'إدارة تفضيلات الإشعارات ↖',
  'notif.tabAll': 'الكل', 'notif.tabNearby': 'تنبيهات قريبة', 'notif.tabOfficial': 'تحديثات رسمية', 'notif.tabReports': 'بلاغاتي',
  'notif.viewReport': 'عرض البلاغ ↖', 'notif.markRead': 'تحديد كمقروء',
  'notif.emptyNearby': 'لا توجد تنبيهات حرائق قريبة بعد. تحقق من موقع التنبيه ونصف القطر في الإعدادات.',
  'notif.emptyOther': 'لا توجد إشعارات في هذه الفئة بعد.',

  'auth.accessTitle': 'يلزم صلاحية السلطات', 'auth.adminTitle': 'يلزم صلاحية المدير',
  'auth.adminText': 'هذه اللوحة متاحة لحسابات المديرين.',
  'dash.eyebrow': 'مساحة عمل المدير / السلطات', 'dash.manage': 'إدارة البلاغ رقم {id}', 'dash.title': 'لوحة البلاغات',
  'dash.lead': 'تابع البلاغات الواردة، وعدّل تفاصيلها، وحدّث حالتها، واحذفها عند الضرورة.',
  'dash.total': 'إجمالي البلاغات', 'dash.officialReports': 'البلاغات الرسمية', 'dash.underReview': 'قيد المراجعة', 'dash.resolved': 'تم حلها',
  'dash.reports': 'البلاغات', 'dash.reportsSub': 'راجع البلاغات وأجرِ التصحيحات أو تحديثات الحالة اللازمة.',
  'dash.search': 'البحث في العنوان أو الموقع', 'dash.searchPh': 'ابحث في البلاغات…', 'dash.date': 'التاريخ',
  'dash.allCats': 'كل الفئات', 'dash.verification': 'التحقق', 'dash.allReports': 'كل البلاغات', 'dash.onlyOfficial': 'رسمية', 'dash.notOfficial': 'غير رسمية',
  'dash.incidentStatus': 'حالة الحادث', 'dash.allStatuses': 'كل الحالات', 'dash.clear': 'مسح التصفية',
  'dash.submitted': 'أُرسل في {date} · {author}', 'dash.anonymous': 'مجهول', 'dash.editLink': 'تعديل البلاغ ↖', 'dash.publicView': 'العرض العام ↖',
  'dash.officialToggle': 'التحقق الرسمي', 'dash.save': 'حفظ تحديث البلاغ',
  'dash.noMatch': 'لا توجد بلاغات تطابق هذه المرشحات.', 'dash.noneYet': 'لم يتم إرسال أي بلاغ بعد.',
  'dash.confirmDelete': 'هل تريد حذف البلاغ «{title}»؟ لا يمكن التراجع عن ذلك.', 'dash.deleted': 'تم حذف البلاغ.',
  'dash.saved': 'تم حفظ تفاصيل الحادث «{title}».',
  'dash.noteLabel': 'ملاحظة السلطات', 'dash.notePh': 'اكتب ملاحظة لهذا البلاغ…', 'dash.addNote': 'إضافة ملاحظة', 'dash.noteAdded': 'تمت إضافة الملاحظة إلى «{title}».',

  'edit.needLogin': 'سجّل الدخول لتعديل بلاغ', 'edit.eyebrow': 'بلاغك', 'edit.title': 'تعديل البلاغ',
  'edit.lead': 'يمكن لصاحب البلاغ أو لموظف السلطات فقط إجراء التعديلات.', 'edit.fieldTitle': 'العنوان',
  'edit.addFiles': 'إضافة صور أو مقاطع فيديو', 'edit.addFilesOpt': '(اختياري، حتى 6 ملفات جديدة)',
  'edit.filesHelp': 'صور ومقاطع فيديو بصيغ MP4 أو WebM أو MOV أو M4V أو OGV؛ الحد الأقصى 100 ميغابايت لكل ملف.', 'edit.saving': 'جارٍ الحفظ…', 'edit.save': 'حفظ التغييرات',

  'nearby.needLogin': 'سجّل الدخول لرؤية الحرائق القريبة', 'nearby.needLoginText': 'اختر موقع التنبيه ونصف القطر في الملف الشخصي والإعدادات.',
  'nearby.eyebrow': 'الوعي المحلي', 'nearby.title': 'الحرائق القريبة',
  'nearby.lead': 'الحوادث داخل مناطق التنبيه السكنية المحفوظة أو ضمن نصف قطر التنبيه للنقاط التي اخترتها.',
  'nearby.configure': 'ضبط منطقة التنبيه', 'nearby.none': 'لم يتم العثور على بلاغات قريبة',
  'nearby.noneText': 'تأكد من أنك حفظت موقع تنبيه في الإعدادات. تحتاج البلاغات القريبة إلى إحداثيات.', 'nearby.choose': 'اختيار على الخريطة',

  'help.eyebrow': 'المساعدة والسلامة', 'help.title': 'أبلغ بمسؤولية',
  'help.lead': 'يساعد FireWatch على مشاركة المعلومات، لكنه لا يحل محل خدمات الطوارئ.',
  'help.h1': 'إذا رأيت حريقًا محتملًا',
  'help.l1': 'انتقل إلى مكان آمن ولا تقترب من الحريق.',
  'help.l2': 'اتصل بخدمات الطوارئ المحلية عند وجود خطر مباشر.',
  'help.l3': 'قدّم وصفًا وموقعًا واضحين إن كان ذلك آمنًا.',
  'help.l4': 'لا تنشر ادعاءات غير مؤكدة على أنها حقائق؛ يُعرض التحقق الرسمي بشكل منفصل.',
  'help.l5': 'لا تعرّض سلامتك للخطر أبدًا من أجل التقاط صورة أو فيديو.',
  'help.h2': 'كيف تعمل البلاغات',
  'help.p2': 'تُنشر بلاغات المجتمع فورًا. وقد يراجع أحد موظفي السلطات البلاغ لاحقًا، ويغيّر حالة الحادث، ويحدد المعلومات على أنها رسمية.',

  'prof.needLogin': 'سجّل الدخول لإدارة إعداداتك.', 'prof.eyebrow': 'الحساب', 'prof.title': 'الملف الشخصي والإعدادات',
  'prof.lead': 'أدِر حسابك، واختر أنواع الإشعارات، وحدّد المنطقة التي تريد تلقي تنبيهات الحرائق القريبة فيها.',
  'prof.tabProfile': 'الملف الشخصي والأمان', 'prof.tabNotif': 'الإشعارات', 'prof.tabAlert': 'منطقة التنبيه',
  'prof.firstName': 'الاسم الأول', 'prof.lastName': 'اللقب', 'prof.email': 'البريد الإلكتروني',
  'prof.photo': 'رفع صورة الملف الشخصي', 'prof.photoHelp': 'اختر صورة من جهازك (الحد الأقصى 10 ميغابايت).', 'prof.uploading': 'جارٍ الرفع…',
  'prof.photoAlt': 'الملف الشخصي',
  'prof.changePw': 'تغيير كلمة المرور', 'prof.pwHelp': 'اترك هذه الحقول فارغة إذا كنت لا تريد تغيير كلمة المرور.',
  'prof.curPw': 'كلمة المرور الحالية', 'prof.newPw': 'كلمة المرور الجديدة', 'prof.confirmPw': 'تأكيد كلمة المرور الجديدة',
  'prof.notifTitle': 'تفضيلات الإشعارات عبر البريد الإلكتروني',
  'prof.notifHelp': 'يرسل FireWatch التنبيهات إلى البريد الإلكتروني المحفوظ في ملفك الشخصي. اختر التحديثات التي تريد تلقيها.',
  'prof.nNearby': 'تنبيهات الحرائق القريبة', 'prof.nAuth': 'تعديلات السلطات على بلاغاتي', 'prof.nComments': 'تعليقات المستخدمين على بلاغاتي',
  'prof.notifHelp2': 'تأكد من أن ملفك الشخصي يحتوي على بريد إلكتروني صالح. تتحكم هذه التفضيلات في التنبيهات عبر البريد؛ ويظل سجل الإشعارات داخل التطبيق متاحًا.',
  'prof.openNotif': 'فتح الإشعارات',
  'prof.areasTitle': 'مناطق التنبيه السكنية الخاصة بي', 'prof.areasHelp': 'اختر عدة مواقع تريد تلقي تنبيهات الحرائق القريبة فيها. لكل نقطة محفوظة نصف قطر تنبيه خاص بها.',
  'prof.gps': 'استخدام موقعي عبر GPS', 'prof.pickMap': 'تحديد عدة نقاط على الخريطة',
  'prof.areaNameAria': 'اسم المنطقة السكنية {n}', 'prof.areaNamePh': 'المنطقة السكنية {n}', 'prof.savedPoints': '{n} نقاط محفوظة',
  'prof.radius': 'نصف القطر: {n} كم', 'prof.remove': 'إزالة', 'prof.noPoints': 'لم يتم تحديد نقاط تنبيه بعد. أضف نقطة أو أكثر على الخريطة.',
  'prof.defaultRadius': 'نصف قطر التنبيه الافتراضي', 'prof.defaultRadiusHelp': 'يُستخدم لكل نقطة محددة ما لم تضبط نصف قطر مختلفًا لتلك النقطة.',
  'prof.alertRadius': 'نصف قطر التنبيه: {n} كم',
  'prof.saving': 'جارٍ الحفظ…', 'prof.saveProfile': 'حفظ الملف الشخصي', 'prof.saveNotif': 'حفظ تفضيلات الإشعارات', 'prof.saveAlert': 'حفظ منطقة التنبيه',
  'prof.errImage': 'اختر ملف صورة.', 'prof.errImageSize': 'يجب ألا يتجاوز حجم صورة الملف الشخصي 10 ميغابايت.', 'prof.photoOk': 'تم رفع صورة الملف الشخصي.',
  'prof.errGeoDenied': 'تم رفض إذن الموقع.',
  'prof.errPwAll': 'املأ حقول كلمة المرور الثلاثة لتغيير كلمة المرور.', 'prof.errPwMatch': 'كلمة المرور الجديدة وتأكيدها غير متطابقتين.',
  'prof.errPwLen': 'استخدم 8 أحرف على الأقل لكلمة المرور الجديدة.', 'prof.saved': 'تم حفظ إعداداتك.',

  'role.admin': 'مدير', 'role.officer': 'موظف سلطات', 'role.user': 'مستخدم',

  'acc.required': 'يلزم أن تكون موظف سلطات', 'acc.eyebrow': 'لوحة الحسابات', 'acc.title': 'نظرة عامة على الحسابات',
  'acc.leadAdmin': 'راقب الحسابات، وأدِر صلاحيات الوصول، وغيّر أدوار الحسابات.',
  'acc.leadOfficer': 'راقب الحسابات المسجلة، وراجع سجل النشر، وعلّق أو احظر الحسابات التي تخالف القواعد. حسابات المديرين وتغيير الأدوار مقيّدة.',
  'acc.search': 'البحث في الحسابات', 'acc.searchPh': 'ابحث باسم المستخدم أو البريد أو الدور أو رقم الحساب…', 'acc.searchAria': 'البحث في الحسابات باسم المستخدم أو البريد أو الدور أو رقم الحساب',
  'acc.loading': 'جارٍ تحميل الحسابات…', 'acc.showing': 'عرض {n} من أصل {total} حسابات', 'acc.clearSearch': 'مسح البحث',
  'acc.none': 'لا توجد حسابات لعرضها.', 'acc.noMatch': 'لا توجد حسابات تطابق «{q}». جرّب اسم مستخدم أو بريدًا أو دورًا آخر.',
  'acc.noEmail': 'لا يوجد بريد إلكتروني', 'acc.posts': 'البلاغات المنشورة: {n}', 'acc.joined': 'انضم في {date}', 'acc.history': 'عرض سجل النشر',
  'acc.suspendedUntil': 'موقوف حتى {date}', 'acc.banned': 'محظور / معطّل', 'acc.modNote': 'ملاحظة الإشراف:',
  'acc.role': 'دور الحساب', 'acc.saveRole': 'حفظ الدور', 'acc.hours': 'مدة التعليق (بالساعات)', 'acc.noteLabel': 'ملاحظة الإشراف',
  'acc.notePh': 'اشرح سبب تعليق هذا الحساب أو حظره.', 'acc.noteHelp': 'الملاحظة مطلوبة للتعليق والحظر.',
  'acc.working': 'جارٍ التنفيذ…', 'acc.suspend': 'تعليق الحساب', 'acc.ban': 'حظر الحساب', 'acc.restore': 'استعادة الحساب',
  'acc.self': 'لا يمكنك تعليق حسابك أو حظره.', 'acc.adminOnly': 'يمكن للمدير فقط الإشراف على حساب مدير آخر.',
  'acc.confirmBan': 'هل تريد حظر {name} نهائيًا؟ لن يتمكن من تسجيل الدخول حتى تتم استعادة حسابه.',
  'acc.okSuspend': 'تم تعليق {name}.', 'acc.okBan': 'تم حظر {name}.', 'acc.okRestore': 'تمت استعادة حساب {name}.', 'acc.okRole': 'تم تحديث دور {name}.',
  'acc.errLoad': 'تعذّر تحميل الحسابات.', 'acc.errAction': 'فشل إجراء الحساب.', 'acc.adminBadge': 'مدير',

  'nf.title': 'الصفحة غير موجودة', 'nf.back': 'العودة إلى الرئيسية',

  'map.eyebrow': 'نظرة جغرافية عامة',
  'map.titleArea': 'تحديد نقاط المنطقة المتضررة', 'map.titlePoints': 'تحديد عدة نقاط تنبيه', 'map.titlePoint': 'اختيار نقطة تنبيه', 'map.title': 'خريطة الحوادث',
  'map.leadArea': 'انقر على ثلاث نقاط على الأقل حول منطقة الحريق المتضررة، ثم أكّد.',
  'map.leadPoints': 'انقر على الخريطة مرة واحدة لكل مكان تريد تلقي تنبيهات فيه. تصبح كل نقطة موقع تنبيه مستقلًا.',
  'map.lead': 'اختر موقعًا على الخريطة أو استكشف بلاغات الحرائق المنشورة.',
  'map.center': 'توسيط على موقعي', 'map.undo': 'تراجع', 'map.confirm': 'تأكيد ({n})',
  'map.errGeo': 'تحديد الموقع الجغرافي غير مدعوم.', 'map.errDenied': 'تم رفض إذن الموقع.',
  'map.popupArea': 'نقطة المنطقة المتضررة {n}', 'map.popupAlert': 'موقع التنبيه {n}',
  'map.viewReport': 'عرض البلاغ', 'map.viewArea': 'عرض المنطقة المتضررة',
  'map.sideSelect': 'تحديد النقاط', 'map.sideMapped': 'البلاغات على الخريطة', 'map.selectedPoints': 'نقاط محددة', 'map.incidents': 'حوادث',
  'map.areaHelp': 'تشكّل ثلاث نقاط على الأقل حدود منطقة البلاغ.', 'map.pointHelp': 'تُحفظ كل نقطة محددة كموقع تنبيه مستقل.',
  'map.boundary': 'حد', 'map.alertPoint': 'نقطة تنبيه', 'map.removeAria': 'إزالة النقطة المحددة {n}',
  'map.mappedHelp': 'تظهر البلاغات التي لها إحداثيات كعلامات. وتظهر مناطق البلاغات المحفوظة كمضلعات مظللة.',
  'map.none': 'لا توجد بلاغات محددة المواقع بعد.', 'map.defaultAlertName': 'نقطة التنبيه {n}',

  'status.reported': 'تم الإبلاغ', 'status.under_review': 'قيد المراجعة', 'status.being_handled': 'قيد المعالجة',
  'status.contained': 'تمت السيطرة عليه', 'status.resolved': 'تم الحل', 'status.false_report': 'بلاغ كاذب', 'status.rejected': 'مرفوض',
  'cat.forest_fire': 'حريق غابات', 'cat.smoke': 'دخان', 'cat.controlled_burn': 'حرق مُسيطر عليه', 'cat.other': 'أخرى',
  'sev.low': 'منخفضة', 'sev.moderate': 'متوسطة', 'sev.high': 'عالية', 'sev.severe': 'شديدة', 'sev.critical': 'حرجة',
}

const DICTS = { en, fr, ar }

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && DICTS[saved]) return saved
  } catch { /* storage unavailable */ }
  const prefs = (typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : []).filter(Boolean)
  for (const p of prefs) {
    const code = String(p).slice(0, 2).toLowerCase()
    if (DICTS[code]) return code
  }
  return 'en'
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detectInitialLang)
  const meta = LANGS.find(l => l.code === lang) || LANGS[0]

  // Keep <html lang/dir> and the tab title in sync with the active language.
  useEffect(() => {
    document.documentElement.lang = meta.code
    document.documentElement.dir = meta.dir
    document.title = DICTS[lang]['meta.title']
  }, [lang, meta])

  const setLang = useCallback(code => {
    if (!DICTS[code]) return
    try { localStorage.setItem(STORAGE_KEY, code) } catch { /* ignore */ }
    setLangState(code)
  }, [])

  const value = useMemo(() => {
    const dict = DICTS[lang]
    const t = (key, vars) => {
      let s = dict[key] ?? en[key] ?? key
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
      return s
    }
    // Translate a backend enum value (status / category / severity); fall back to a readable form.
    const label = (prefix, value, fallback) => {
      const key = `${prefix}.${value}`
      if (dict[key] || en[key]) return t(key)
      return String(value ?? fallback ?? '').replaceAll('_', ' ')
    }
    const fmt = (v, opts) => { try { return new Date(v).toLocaleString(meta.locale, opts) } catch { return String(v) } }
    const fmtDate = v => { try { return new Date(v).toLocaleDateString(meta.locale) } catch { return String(v) } }
    const fmtDateTime = v => fmt(v)
    return { lang, dir: meta.dir, setLang, t, label, fmtDate, fmtDateTime }
  }, [lang, meta, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export const useI18n = () => useContext(I18nContext)

// Compact language picker used in the top bar.
export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n()
  return <div className="lang-switch" role="group" aria-label={t('lang.label')}>
    {LANGS.map(l => <button key={l.code} type="button" lang={l.code} title={l.label} aria-pressed={lang === l.code}
      className={lang === l.code ? 'active' : ''} onClick={() => setLang(l.code)}>{l.short}</button>)}
  </div>
}
