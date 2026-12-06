/**
 * The ONE route table: every web route FliHub answers, named as a verb (plan §4 FliHub; names from
 * c3-flihub §4.2, kebab). It feeds the call recorder (`seam.ts`) and the manifest (`manifest.ts`,
 * `api/openrpc.json`). A new route needs a row here: `test/routeTable.test.ts` fails without one.
 *
 * Several routes may share a verb (the ones c3 calls "merged"). `star` marks a person-only verb
 * (c3 §4.3, plus the Hold that deletes local files): the front door (`seam.ts`) refuses it to anyone
 * but a proven person. `when` tells the door which of a verb's routes a call means. Handlers are
 * unchanged and nothing reads `effect`.
 */

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type Effect = 'read-only' | 'reversible-write' | 'destructive' | 'external-side-effect';

/** The ids that may be recorded (David: ids only), each with the shape a value must have. */
export const ID_PATTERNS = {
  brand: '^[a-z0-9][a-z0-9-]{0,40}$',
  project: '^[a-zA-Z][0-9]{2}(-[a-zA-Z0-9-]{1,100})?$',
  code: '^[a-zA-Z][0-9]{2}(-[a-zA-Z0-9-]{1,100})?$',
  // A video folder name: kebab, at most 6 words and 48 characters (longest seen: 24, 4 words).
  video: '^(?=.{1,48}$)[a-z0-9]+(-[a-z0-9]+){0,5}$',
  // The only `id` is a mic check session, a UUID.
  id: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
} as const;
export type IdName = keyof typeof ID_PATTERNS;

/** Where an id is read from: `params.<name>`, `body.<name>` or `query.<name>`. */
export type IdSource = `${'params' | 'body' | 'query'}.${string}`;

export interface Route {
  method: Method;
  /** The full Express path. */
  path: string;
  verb: string;
  effect: Effect;
  description: string;
  ids?: Partial<Record<IdName, IdSource>>;
  star?: true;
  /** `POST /api/rpc`: the verb is in the body, and the door records it. */
  door?: true;
  /**
   * For a verb with several routes: on `/api/rpc` this one is meant when any of these inputs is given.
   * A route without `when` is the verb's default.
   */
  when?: readonly string[];
}

/** A route that is not a verb, and so is not recorded: bytes, developer pages, the mic tick. */
export interface NotVerb {
  method: Method;
  path: string;
  verb: null;
  why: string;
}

type Extra = Pick<Route, 'ids' | 'star' | 'door' | 'when'>;

const row =
  (effect: Effect) =>
  (method: Method, path: string, verb: string, description: string, extra: Extra = {}): Route => ({
    method,
    path,
    verb,
    effect,
    description,
    ...extra,
  });
const read = row('read-only');
const write = row('reversible-write');
const destroy = row('destructive');
const outside = row('external-side-effect');

const notVerb = (method: Method, path: string, why: string): NotVerb => ({
  method,
  path,
  verb: null,
  why,
});

const code: Extra = { ids: { code: 'params.code' } };
const session: Extra = { ids: { id: 'params.id' } };
const starred: Extra = { star: true };
const starredCode: Extra = { star: true, ids: { code: 'params.code' } };

export const ROUTES: readonly (Route | NotVerb)[] = [
  // The door, context, system
  read('GET', '/api/describe', 'system.describe', 'FliHub describes itself (describe/1).'),
  read('POST', '/api/rpc', 'system.describe', 'The JSON-RPC door.', { door: true }),
  read('GET', '/api/openrpc.json', 'system.manifest', 'FliHub’s manifest of verbs.'),
  read('GET', '/api/context', 'context.get', 'The open brand, project and video.'),
  write('POST', '/api/context', 'context.set', 'Point FliHub at a brand, project and video.', {
    ids: { brand: 'body.brand', project: 'body.project', video: 'body.video' },
  }),
  read('GET', '/api/system/health', 'system.health', 'Whether the server answers.'),
  read('GET', '/api/system/environment', 'system.status', 'The platform FliHub runs on.'),
  read('GET', '/api/system/watchers', 'system.status', 'The folder watchers in use.'),

  // Config, brands
  read('GET', '/api/config', 'config.get', 'FliHub’s settings.'),
  read('GET', '/api/query/config', 'config.get', 'Stages, priorities, tags and common names.'),
  write('POST', '/api/config', 'config.set', 'Change FliHub’s settings.'),
  read('GET', '/api/brands', 'brand.list', 'The brands and which one is active.'),
  write('POST', '/api/brands/switch', 'brand.switch', 'Switch the active brand.', {
    ids: { brand: 'body.key' },
  }),

  // Incoming takes, B-roll
  read('GET', '/api/files', 'take.list', 'The takes waiting in Incoming.'),
  read('GET', '/api/suggested-naming', 'take.suggest', 'The suggested name for the next take.'),
  write('POST', '/api/rename', 'take.promote', 'File a take into the project under a name.'),
  destroy(
    'DELETE',
    '/api/files/:encodedPath',
    'take.forget',
    'Drop a take from the Incoming list.'
  ),
  write('POST', '/api/trash', 'take.discard', 'Move an incoming take to the trash.'),
  read(
    'GET',
    '/api/recordings/recent-renames',
    'take.renames.list',
    'Recent renames that can be undone.'
  ),
  write('POST', '/api/recordings/undo-rename', 'take.renames.undo', 'Undo one recent rename.'),
  write('POST', '/api/recordings/rename-chapter', 'chapter.relabel', 'Change a chapter’s label.'),
  read('GET', '/api/broll', 'broll.list', 'The project’s B-roll files.'),
  destroy('DELETE', '/api/broll/:filename', 'broll.discard', 'Discard a B-roll file.'),
  outside(
    'POST',
    '/api/broll-register',
    'broll.send',
    'Send an incoming take to FliStudio’s B-roll.'
  ),

  // Sets
  read('GET', '/api/sets', 'set.list', 'The recording sets.'),
  write('POST', '/api/sets/active', 'set.activate', 'Make a recording set the active one.'),
  write('POST', '/api/sets', 'set.create', 'Create a recording set.'),

  // Recordings
  read('GET', '/api/recordings', 'recording.list', 'The open project’s recordings.'),
  write('POST', '/api/recordings/safe', 'recording.safe', 'Mark recordings safe.'),
  write('POST', '/api/recordings/restore', 'recording.restore', 'Bring safe recordings back.'),
  write(
    'POST',
    '/api/recordings/aspect-dismiss',
    'recording.aspect.dismiss',
    'Dismiss an aspect warning.'
  ),
  write('POST', '/api/recordings/park', 'recording.park', 'Park recordings.'),
  write('POST', '/api/recordings/unpark', 'recording.unpark', 'Unpark recordings.'),
  write('POST', '/api/recordings/trash', 'recording.trash', 'Move recordings to the trash.'),

  // Segments
  write(
    'POST',
    '/api/segments/op',
    'segment.apply',
    'Replace, insert, reorder or delete segments.'
  ),
  read('POST', '/api/segments/preview', 'segment.preview', 'Show what a segment change would do.'),
  write('POST', '/api/segments/undo', 'segment.undo', 'Undo a segment change.'),
  write('POST', '/api/segments/placeholder', 'segment.mark', 'Mark a take as a placeholder.'),
  read('GET', '/api/segments/journal', 'segment.history', 'The segment change journal.'),

  // Batch and chapter operations
  read('GET', '/api/manage/recordings-folder-path', 'edit.prep', 'The recordings folder’s path.', {
    when: ['folderOnly'],
  }),
  write('POST', '/api/manage/bulk-rename', 'recording.rename-batch', 'Rename several recordings.'),
  write('POST', '/api/manage/undo-rename', 'recording.batch.undo', 'Undo the last batch rename.'),
  write(
    'POST',
    '/api/manage/rename-chapter',
    'chapter.rename',
    'Renumber a chapter and its files.'
  ),
  write('POST', '/api/manage/swap-chapters', 'chapter.swap', 'Swap two chapters.'),
  write(
    'POST',
    '/api/manage/renumber-chapter',
    'chapter.renumber',
    'Close the gaps in a chapter’s sequence.'
  ),
  write('POST', '/api/manage/split-chapter', 'chapter.split', 'Split a chapter in two.'),
  write(
    'POST',
    '/api/manage/regen-transcripts',
    'transcript.queue-all',
    'Transcribe recordings again.',
    { when: ['files', 'force'] }
  ),
  write(
    'POST',
    '/api/manage/regen-chapters',
    'chapter.previews.generate',
    'Retired: answers 410 Gone.'
  ),
  write('POST', '/api/manage/regen-all', 'chapter.previews.generate', 'Retired: answers 410 Gone.'),
  destroy(
    'DELETE',
    '/api/manage/delete-transcripts',
    'transcript.delete-many',
    'Delete transcripts.',
    starred
  ),
  destroy(
    'DELETE',
    '/api/manage/delete-subfolder',
    'project.subfolder.delete',
    'Delete a project subfolder.',
    starred
  ),

  // Transcripts
  read('GET', '/api/transcriptions', 'transcript.jobs', 'The transcription queue.'),
  read(
    'GET',
    '/api/transcriptions/status/:filename',
    'transcript.status',
    'One recording’s transcription status.'
  ),
  read('GET', '/api/transcriptions/transcript/:filename', 'transcript.get', 'One transcript.'),
  destroy(
    'DELETE',
    '/api/transcriptions/transcript/:filename',
    'transcript.delete',
    'Delete one transcript.',
    {
      ids: { project: 'query.project' },
    }
  ),
  write(
    'POST',
    '/api/transcriptions/queue',
    'transcript.queue',
    'Queue a recording for transcription.'
  ),
  write(
    'POST',
    '/api/transcriptions/cancel',
    'transcript.cancel',
    'Cancel a queued transcription: one still in FliHub’s queue, or a FliTools job still queued (pass 2 included). A running one is refused with the reason.'
  ),
  write(
    'POST',
    '/api/transcriptions/queue-all',
    'transcript.queue-all',
    'Queue every pending recording.'
  ),
  read(
    'GET',
    '/api/transcriptions/pending-count',
    'transcript.pending',
    'How many recordings have no transcript.'
  ),
  read(
    'GET',
    '/api/transcriptions/combined',
    'transcript.combined',
    'The project’s combined transcript.'
  ),
  read(
    'GET',
    '/api/transcriptions/chapter-status/:chapter',
    'transcript.chapter.status',
    'A chapter’s transcript status.'
  ),
  write(
    'POST',
    '/api/transcriptions/combine-chapter',
    'transcript.chapter.combine',
    'Combine a chapter’s transcripts.'
  ),

  // Project state, titles, words
  read(
    'GET',
    '/api/projects/:code/state',
    'project.state.get',
    'A project’s notes and state.',
    code
  ),
  write('POST', '/api/projects/:code/state', 'project.state.set', 'Save a project’s state.', code),
  write(
    'PATCH',
    '/api/projects/:code/state/dictionary',
    'project.dictionary.set',
    'Set a project’s dictionary.',
    code
  ),
  read('GET', '/api/projects/:code/words', 'words.list', 'A project’s word list.', code),
  write('POST', '/api/projects/:code/words', 'words.add', 'Add to a project’s word list.', code),
  destroy(
    'DELETE',
    '/api/projects/:code/words',
    'words.remove',
    'Remove from a project’s word list.',
    code
  ),
  write('PUT', '/api/projects/:code/title', 'project.title.set', 'Set a project’s title.', code),
  write('PUT', '/api/projects/:code/ships', 'project.ships.set', 'Set how a project ships.', code),
  write(
    'PUT',
    '/api/projects/:code/chapters/:chapter/title',
    'chapter.title.set',
    'Set a chapter’s title.',
    code
  ),

  // Projects
  read('GET', '/api/projects/next-code', 'project.next-code', 'The next free project code.'),
  write('POST', '/api/projects', 'project.create', 'Create a project.', {
    ids: { code: 'body.code' },
  }),
  read('GET', '/api/projects/stats', 'project.stats', 'Statistics for every project.'),
  write(
    'PUT',
    '/api/projects/:code/priority',
    'project.priority.set',
    'Pin or unpin a project.',
    code
  ),
  write('PUT', '/api/projects/:code/stage', 'project.stage.set', 'Set a project’s stage.', code),
  destroy(
    'DELETE',
    '/api/projects/:code',
    'project.delete',
    'Delete a project for good.',
    starredCode
  ),
  read('GET', '/api/projects/:code/disk', 'project.disk', 'A project’s disk use.', code),
  read(
    'POST',
    '/api/projects/disk/scan-all',
    'project.disk.scan',
    'Measure every project’s disk use.'
  ),
  read(
    'GET',
    '/api/projects/:code/transcript-sync',
    'project.transcript.sync',
    'Recordings against transcripts.',
    code
  ),
  read('GET', '/api/projects/:code/trash', 'trash.list', 'A project’s trash.', code),
  destroy(
    'DELETE',
    '/api/projects/:code/trash',
    'trash.empty',
    'Empty a project’s trash for good.',
    starredCode
  ),
  write(
    'POST',
    '/api/projects/:code/inbox/write',
    'inbox.write',
    'Write a file into a project’s inbox.',
    code
  ),

  // Chapter check and final video
  read('GET', '/api/projects/:code/final', 'project.final.get', 'The project’s final video.', code),
  read(
    'GET',
    '/api/projects/:code/chapters',
    'chapter.timestamps.get',
    'Chapter timestamps.',
    code
  ),
  read(
    'POST',
    '/api/projects/:code/chapters/verify',
    'chapter.timestamps.verify',
    'Check chapter timestamps.',
    code
  ),
  read(
    'GET',
    '/api/projects/:code/chapters/overrides',
    'chapter.override.list',
    'Chapter timestamp overrides.',
    code
  ),
  write(
    'POST',
    '/api/projects/:code/chapters/override',
    'chapter.override.set',
    'Override a chapter timestamp.',
    code
  ),
  destroy(
    'DELETE',
    '/api/projects/:code/chapters/override/:chapter/:name',
    'chapter.override.delete',
    'Remove a chapter override.',
    code
  ),

  // Storage
  read(
    'GET',
    '/api/projects/:code/storage-tree',
    'storage.tree',
    'Where a project’s files are.',
    code
  ),
  destroy(
    'POST',
    '/api/projects/:code/hold',
    'storage.hold',
    'Move a project’s heavy files to the holding drive: copy, check, then delete locally.',
    starredCode
  ),
  write(
    'POST',
    '/api/projects/:code/restore-held',
    'storage.restore',
    'Bring held files back.',
    code
  ),
  destroy(
    'POST',
    '/api/projects/:code/archive',
    'storage.archive',
    'Archive a project and remove the local copy.',
    starredCode
  ),
  write(
    'POST',
    '/api/projects/:code/unarchive',
    'storage.unarchive',
    'Bring an archived project back.',
    code
  ),
  destroy(
    'POST',
    '/api/projects/:code/held-archive',
    'storage.archive-held',
    'Archive a held project.',
    starredCode
  ),
  read(
    'GET',
    '/api/projects/:code/storage-activity',
    'storage.activity',
    'A project’s storage log.',
    code
  ),

  // Old hold (April archive flow)
  read('GET', '/api/projects/ssd-status', 'storage.status', 'Whether the holding drive is there.'),
  read(
    'GET',
    '/api/projects/:code/hold/status',
    'storage.status',
    'A project’s hold status.',
    code
  ),
  read(
    'GET',
    '/api/projects/archive-inventory',
    'storage.status',
    'What the holding drive holds.',
    { when: ['inventory'] }
  ),
  read(
    'POST',
    '/api/projects/:code/hold/verify',
    'storage.hold.verify',
    'Old flow: check a held copy.',
    code
  ),
  destroy(
    'DELETE',
    '/api/projects/:code/local',
    'storage.local.delete',
    'Old flow: delete the local copy.',
    starredCode
  ),
  write(
    'POST',
    '/api/projects/:code/hold/restore',
    'storage.hold.restore',
    'Old flow: restore a held copy.',
    code
  ),
  destroy(
    'DELETE',
    '/api/projects/:code/holding',
    'storage.holding.delete',
    'Old flow: delete the held copy.',
    starredCode
  ),
  write(
    'POST',
    '/api/projects/batch-offload',
    'storage.batch.offload',
    'Old flow: hold several projects.'
  ),
  destroy(
    'POST',
    '/api/projects/batch-delete-local',
    'storage.batch.delete-local',
    'Old flow: delete several local copies.',
    starred
  ),

  // Assets
  read('GET', '/api/assets/incoming', 'asset.incoming.list', 'Images waiting to be assigned.'),
  destroy(
    'DELETE',
    '/api/assets/incoming/:encodedPath',
    'asset.incoming.delete',
    'Delete a waiting image.'
  ),
  write(
    'POST',
    '/api/assets/clipboard/incoming',
    'asset.incoming.paste',
    'Paste an image into the waiting list.'
  ),
  read('GET', '/api/assets/images', 'asset.list', 'The project’s images.'),
  read('GET', '/api/assets/next-image-order', 'asset.order.next', 'The next image number.'),
  write('POST', '/api/assets/assign', 'asset.assign', 'Assign an image to a recording.'),
  write('POST', '/api/assets/clipboard/assign', 'asset.paste', 'Paste an image and assign it.'),
  destroy('DELETE', '/api/assets/images/:filename', 'asset.delete', 'Delete an image.'),
  read('GET', '/api/assets/prompt/:filename', 'asset.prompt.get', 'An image’s prompt.'),
  write('POST', '/api/assets/prompt', 'asset.prompt.save', 'Save an image prompt.'),
  destroy(
    'DELETE',
    '/api/assets/prompt/:filename',
    'asset.prompt.delete',
    'Delete an image prompt.'
  ),
  notVerb('GET', '/api/assets/image/:encodedPath', 'image bytes'),

  // Thumbnails
  read('GET', '/api/thumbs', 'thumb.list', 'The project’s thumbnails.'),
  write('POST', '/api/thumbs/import', 'thumb.import', 'Import thumbnails from a zip.'),
  write('POST', '/api/thumbs/reorder', 'thumb.reorder', 'Reorder thumbnails.'),
  destroy('DELETE', '/api/thumbs/:filename', 'thumb.delete', 'Delete a thumbnail.'),
  read('GET', '/api/thumbs/zips', 'thumb.zip.list', 'Thumbnail zips in the download folder.'),
  read(
    'GET',
    '/api/thumbs/zip/:filename/contents',
    'thumb.zip.contents',
    'What a thumbnail zip holds.'
  ),
  destroy('DELETE', '/api/thumbs/zip/:filename', 'thumb.zip.delete', 'Delete a thumbnail zip.'),
  notVerb('GET', '/api/thumbs/image/:filename', 'image bytes'),

  // Edit prep, opening things
  read('GET', '/api/edit/prep', 'edit.prep', 'What edit preparation would use.'),
  write('POST', '/api/edit/create-folder', 'edit.folder.create', 'Make one edit folder.', {
    when: ['folder'],
  }),
  write('POST', '/api/edit/create-folders', 'edit.folder.create', 'Make the edit folders.'),
  outside('POST', '/api/system/open-folder', 'system.folder.open', 'Open a folder on this Mac.', {
    ids: { code: 'body.projectCode' },
  }),
  outside('POST', '/api/system/open-file', 'system.file.open', 'Open a project file on this Mac.'),
  outside(
    'POST',
    '/api/system/open-file-by-path',
    'system.file.open',
    'Open a file on this Mac by its path.',
    { when: ['filePath'] }
  ),
  read('GET', '/api/system/path-exists', 'system.path.exists', 'Whether a path exists.'),

  // POEM / YLO
  read('GET', '/api/poem-wui/status', 'poem.status', 'Whether the project can be sent on.'),
  outside('POST', '/api/poem-wui/send', 'poem.send', 'Send the transcript to POEM.'),
  outside(
    'POST',
    '/api/poem-wui/send-ylo',
    'poem.ylo.send',
    'Send the transcript to YouTube Launch Optimizer.',
    starred
  ),
  outside('POST', '/api/poem-wui/resume', 'poem.resume', 'Load the saved workflow back into POEM.'),
  read('GET', '/api/poem-wui/brand-config', 'poem.brand.get', 'The brand’s publishing config.'),
  write(
    'POST',
    '/api/poem-wui/brand-config',
    'poem.brand.set',
    'Save the brand’s publishing config.'
  ),
  read('GET', '/api/poem-wui/chapter-data', 'poem.chapters.get', 'Chapters for publishing.'),

  // MicCheck
  write('POST', '/api/miccheck/session/start', 'miccheck.start', 'Start a microphone check.'),
  write(
    'POST',
    '/api/miccheck/session/:id/event',
    'miccheck.event',
    'Note an event in a microphone check.',
    session
  ),
  write(
    'POST',
    '/api/miccheck/session/:id/room-reference',
    'miccheck.room-reference',
    'Set the room noise reference.',
    session
  ),
  write(
    'POST',
    '/api/miccheck/session/:id/finish',
    'miccheck.finish',
    'Finish a microphone check.',
    session
  ),
  destroy(
    'POST',
    '/api/miccheck/session/abandon',
    'miccheck.abandon',
    'Abandon the running microphone check.'
  ),
  read('GET', '/api/query/miccheck/live', 'miccheck.live', 'The running microphone check.'),
  read(
    'GET',
    '/api/query/miccheck/sessions',
    'miccheck.sessions.list',
    'Finished microphone checks.'
  ),
  read(
    'GET',
    '/api/query/miccheck/sessions/:id',
    'miccheck.sessions.get',
    'One microphone check report.',
    session
  ),
  notVerb('POST', '/api/miccheck/session/:id/tick', 'the one-a-second mic sample'),

  // Read query API (any project)
  read(
    'GET',
    '/api/query/projects/resolve',
    'project.resolve',
    'Find a project from a code or name.'
  ),
  read('GET', '/api/query/projects', 'project.list', 'The projects.'),
  read('GET', '/api/query/projects/:code', 'project.get', 'One project.', code),
  read(
    'GET',
    '/api/query/projects/:code/export',
    'project.export',
    'A project’s data in one answer.',
    code
  ),
  read(
    'GET',
    '/api/query/projects/:code/recordings',
    'recording.list',
    'A project’s recordings.',
    code
  ),
  read('GET', '/api/query/projects/:code/images', 'asset.list', 'A project’s images.', code),
  read(
    'GET',
    '/api/query/projects/:code/transcript/text',
    'transcript.combined',
    'A project’s transcript as text.',
    code
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts',
    'transcript.list',
    'A project’s transcripts.',
    code
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts/:recording',
    'transcript.get',
    'One transcript of a project.',
    code
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts/:recording/srt',
    'transcript.srt',
    'A recording’s captions.',
    code
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts/chapters/:chapterName/srt',
    'transcript.srt',
    'A chapter’s captions.',
    code
  ),
  read('GET', '/api/query/projects/:code/chapters', 'chapter.list', 'A project’s chapters.', code),
  read('GET', '/api/query/projects/:code/inbox', 'inbox.list', 'A project’s inbox.', code),
  read(
    'GET',
    '/api/query/projects/:code/inbox/:subfolder/:filename',
    'inbox.get',
    'One inbox file.',
    code
  ),

  // Legacy chapter videos (creation is gone)
  read('GET', '/api/chapters/config', 'chapter.previews.config.get', 'Retired setting.'),
  write('PUT', '/api/chapters/config', 'chapter.previews.config.set', 'Retired: answers 410 Gone.'),
  write(
    'POST',
    '/api/chapters/generate',
    'chapter.previews.generate',
    'Retired: answers 410 Gone.'
  ),
  read(
    'GET',
    '/api/chapters/status',
    'chapter.previews.status',
    'Chapter preview videos already made.'
  ),

  // Not verbs: video bytes and developer pages
  notVerb('GET', '/api/video/:projectCode/:folder/:filename', 'video bytes'),
  notVerb('GET', '/api/video/recordings/:filename', 'video bytes'),
  notVerb('GET', '/api/video/incoming/:filename', 'video bytes'),
  notVerb('GET', '/api/developer/project-state', 'developer page'),
  notVerb('GET', '/api/developer/config', 'developer page'),
  notVerb('GET', '/api/developer/telemetry', 'developer page'),
  notVerb('GET', '/api/screen-token', 'the screen’s own proof of who it is'),
];

export const isVerbRoute = (r: Route | NotVerb): r is Route => r.verb !== null;
