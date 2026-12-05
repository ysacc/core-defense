import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ecosystemNavigation } from '../ecosystem.mjs';

const arcade = 'https://games.example.test';

test('keeps navigation absent when destinations are unset', () => {
  assert.equal(ecosystemNavigation({ PUBLIC_NEWS_URL: ' ' }, arcade), '');
});

test('renders links only for the configured products', () => {
  const links = ecosystemNavigation({
    PUBLIC_ANIME_WIKI_URL: 'https://anime.example.test/',
    PUBLIC_NEWS_URL: 'https://news.example.test/latest',
  }, arcade);
  assert.match(links, /href="https:\/\/anime\.example\.test\/"[^]*Anime Wiki/);
  assert.match(links, /href="https:\/\/news\.example\.test\/latest"[^]*Noticias/);
  assert.doesNotMatch(links, /Portal principal/);
});

test('rejects non-HTTPS, credentials, query strings, fragments and self links', () => {
  for (const url of ['http://news.example.test', 'https://user:secret@news.example.test',
    'https://news.example.test?q=x', 'https://news.example.test/#x', 'javascript:alert(1)', arcade]) {
    assert.throws(() => ecosystemNavigation({ PUBLIC_NEWS_URL: url }, arcade), /PUBLIC_NEWS_URL/);
  }
});

test('rejects duplicate destinations', () => {
  assert.throws(() => ecosystemNavigation({
    PUBLIC_ANIME_WIKI_URL: 'https://anime.example.test',
    PUBLIC_NEWS_URL: 'https://anime.example.test/',
  }, arcade), /PUBLIC_NEWS_URL/);
});
