import { describe, expect, test } from 'vitest';
import {
  localDateTimeCandidatesInTimezone,
  localDateTimeInputInTimezone,
  localDateTimeToIsoInTimezone,
} from './sjmJourneyTime.js';

describe('SJM datetime-local conversion', () => {
 test('renders Nairobi local time without shifting the stored instant',()=>{
  expect(localDateTimeInputInTimezone('2026-10-27T22:30:00.000Z','Africa/Nairobi')).toBe('2026-10-28T01:30');
 });
 test('renders a stored instant using the journey timezone',()=>{
  expect(localDateTimeInputInTimezone('2026-10-27T22:30:00.000Z','Europe/Paris')).toBe('2026-10-27T23:30');
 });
 test('returns an empty field when the instant/timezone is unavailable',()=>{
  expect(localDateTimeInputInTimezone(null,'Africa/Nairobi')).toBe('');
  expect(localDateTimeInputInTimezone('not-a-date','Africa/Nairobi')).toBe('');
  expect(localDateTimeInputInTimezone('2026-10-27T22:30:00.000Z','Not/AZone')).toBe('');
 });
 test('converts an unambiguous Nairobi wall time to one exact instant',()=>{
  const candidates=localDateTimeCandidatesInTimezone('2026-12-15T10:00','Africa/Nairobi');
  expect(candidates).toHaveLength(1);
  expect(candidates[0].instant).toBe('2026-12-15T07:00:00.000Z');
  expect(localDateTimeToIsoInTimezone('2026-12-15T10:00','Africa/Nairobi')).toBe('2026-12-15T07:00:00.000Z');
 });
 test('rejects a non-existent spring-forward local time instead of guessing',()=>{
  expect(localDateTimeCandidatesInTimezone('2026-03-29T02:30','Europe/Paris')).toEqual([]);
  expect(localDateTimeToIsoInTimezone('2026-03-29T02:30','Europe/Paris')).toBe('');
 });
 test('returns both fall-back occurrences and requires an explicit choice',()=>{
  const value='2026-10-25T02:30';
  expect(localDateTimeCandidatesInTimezone(value,'Europe/Paris')).toEqual([
   {instant:'2026-10-25T00:30:00.000Z',offsetMinutes:120},
   {instant:'2026-10-25T01:30:00.000Z',offsetMinutes:60},
  ]);
  expect(localDateTimeToIsoInTimezone(value,'Europe/Paris')).toBe('');
  expect(localDateTimeToIsoInTimezone(value,'Europe/Paris','earlier')).toBe('2026-10-25T00:30:00.000Z');
  expect(localDateTimeToIsoInTimezone(value,'Europe/Paris','later')).toBe('2026-10-25T01:30:00.000Z');
 });
 test('returns no candidates for an invalid timezone or malformed input',()=>{
  expect(localDateTimeCandidatesInTimezone('2026-12-15T10:00','Mars/Olympus')).toEqual([]);
  expect(localDateTimeCandidatesInTimezone('not-a-date','Africa/Nairobi')).toEqual([]);
 });
});
