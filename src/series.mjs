// The kinds of story on this site. Every story has exactly one. To add a kind, add it here.
export const SERIES = ['Shore story', 'Did you know', 'Neighbours', 'Road trip', 'Behind the motel'];
export const seriesSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
