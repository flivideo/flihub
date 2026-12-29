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

/** A plain JSON Schema fragment. */
export type InputSchema = Readonly<Record<string, unknown>>;

/** One input a route reads from its query (a GET) or its body (the rest). */
export interface Input {
  schema: InputSchema;
  /** The route refuses a call that leaves it out. */
  required: boolean;
  description: string;
}

export interface Route {
  method: Method;
  /** The full Express path. */
  path: string;
  verb: string;
  effect: Effect;
  description: string;
  ids?: Partial<Record<IdName, IdSource>>;
  /** Every input the handler reads that is not an address part or an id: `{}` says it reads none. */
  inputs: Readonly<Record<string, Input>>;
  /** Ids the handler refuses without, though they are not in its address. */
  requiredIds?: readonly IdName[];
  /**
   * For a handler that passes its body on whole: the `file#Type` (from the repo root) of that body,
   * whose property names are then its inputs.
   */
  bodyType?: `${string}#${string}`;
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

type Extra = Pick<Route, 'inputs' | 'ids' | 'star' | 'door' | 'when' | 'bodyType' | 'requiredIds'>;

const input = (schema: InputSchema, description: string): Input => ({
  schema,
  required: false,
  description,
});
const need = (optional: Input): Input => ({ ...optional, required: true });

const str = (description: string) => input({ type: 'string' }, description);
const int = (description: string) => input({ type: 'integer' }, description);
const num = (description: string) => input({ type: 'number' }, description);
const bool = (description: string) => input({ type: 'boolean' }, description);
const obj = (description: string) => input({ type: 'object' }, description);
const list = (description: string) =>
  input({ type: 'array', items: { type: 'string' } }, description);
const oneOf = (values: readonly string[], description: string) =>
  input({ type: 'string', enum: values }, description);

const OBJECTS = { type: 'array', items: { type: 'object' } };
const COMMON_NAMES = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      autoSequence: { type: 'boolean' },
      suggestTags: { type: 'array', items: { type: 'string' } },
      chapterFilter: {},
    },
    required: ['name'],
  },
};
/** fli-core's `WordInput` and `WordRef`, in outline: the route checks them in full. */
const WORD_ENTRY = {
  type: 'object',
  properties: {
    kind: { type: 'string', enum: ['name', 'rule', 'filler', 'off'] },
    term: { type: 'string' },
    heardAs: { type: 'array', items: { type: 'string' } },
    merge: { type: 'boolean' },
  },
  required: ['kind'],
};
const WORD_REF = {
  type: 'object',
  properties: { kind: WORD_ENTRY.properties.kind, text: { type: 'string' } },
  required: ['kind', 'text'],
};
const MIC_DEVICE = {
  type: 'object',
  properties: {
    label: { type: 'string' },
    sampleRate: { type: 'number' },
    channelCount: { type: 'number' },
    sampleSize: { type: 'number' },
  },
  required: ['label'],
};

const row =
  (effect: Effect) =>
  (method: Method, path: string, verb: string, description: string, extra: Extra): Route => ({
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

const code = { ids: { code: 'params.code' } } as const;
const session = { ids: { id: 'params.id' } } as const;
const starred = { star: true } as const;
const starredCode = { star: true, ...code } as const;

export const ROUTES: readonly (Route | NotVerb)[] = [
  // The door, context, system
  read('GET', '/api/describe', 'system.describe', 'FliHub describes itself (describe/1).', {
    inputs: {},
  }),
  read('POST', '/api/rpc', 'system.describe', 'The JSON-RPC door.', { door: true, inputs: {} }),
  read('GET', '/api/openrpc.json', 'system.manifest', 'FliHub’s manifest of verbs.', {
    inputs: {},
  }),
  read('GET', '/api/context', 'context.get', 'The open brand, project and video.', { inputs: {} }),
  write('POST', '/api/context', 'context.set', 'Point FliHub at a brand, project and video.', {
    ids: { brand: 'body.brand', project: 'body.project', video: 'body.video' },
    bodyType: 'shared/contextSchemas.ts#ContextBody',
    inputs: {},
  }),
  read('GET', '/api/system/health', 'system.health', 'Whether the server answers.', { inputs: {} }),
  read('GET', '/api/system/environment', 'system.status', 'The platform FliHub runs on.', {
    inputs: {},
  }),
  read('GET', '/api/system/watchers', 'system.status', 'The folder watchers in use.', {
    inputs: {},
  }),

  // Config, brands
  read('GET', '/api/config', 'config.get', 'FliHub’s settings.', { inputs: {} }),
  read('GET', '/api/query/config', 'config.get', 'Stages, priorities, tags and common names.', {
    inputs: {},
  }),
  write('POST', '/api/config', 'config.set', 'Change FliHub’s settings.', {
    inputs: {
      watchDirectory: str('Folder watched for new takes.'),
      projectDirectory: str('Folder of the open project.'),
      projectsRootDirectory: str('Folder that holds all projects.'),
      activeProject: str('Folder name of the selected project.'),
      imageSourceDirectory: str('Folder that incoming images come from.'),
      glingDictionary: list('Words for the transcription dictionary; replaces the list.'),
      commonNames: input(COMMON_NAMES, 'Quick-pick recording names; replaces the list.'),
      machineRole: oneOf(['recorder', 'editor'], 'This machine’s role.'),
      holdingPath: str('Holding drive folder.'),
      publishedPath: str('Published archive folder.'),
    },
  }),
  read('GET', '/api/brands', 'brand.list', 'The brands and which one is active.', { inputs: {} }),
  write('POST', '/api/brands/switch', 'brand.switch', 'Switch the active brand.', {
    ids: { brand: 'body.key' },
    requiredIds: ['brand'],
    inputs: {},
  }),

  // Incoming takes, B-roll
  read('GET', '/api/files', 'take.list', 'The takes waiting in Incoming.', { inputs: {} }),
  read('GET', '/api/suggested-naming', 'take.suggest', 'The suggested name for the next take.', {
    inputs: {},
  }),
  write('POST', '/api/rename', 'take.promote', 'File a take into the project under a name.', {
    inputs: {
      originalPath: need(str('Path of the take in Incoming.')),
      name: need(str('Recording name, kebab-case.')),
      chapter: str('Chapter number, two digits, needed unless destination is b-roll.'),
      sequence: str('Sequence number within the chapter.'),
      tags: list('Tags added to the file name.'),
      destination: oneOf(
        ['recordings', 'b-roll'],
        'Where the take goes; recordings when left out.'
      ),
    },
  }),
  destroy(
    'DELETE',
    '/api/files/:encodedPath',
    'take.forget',
    'Drop a take from the Incoming list.',
    { inputs: {} }
  ),
  write('POST', '/api/trash', 'take.discard', 'Move an incoming take to the trash.', {
    inputs: { path: need(str('Path of the incoming take.')) },
  }),
  read(
    'GET',
    '/api/recordings/recent-renames',
    'take.renames.list',
    'Recent renames that can be undone.',
    { inputs: {} }
  ),
  write('POST', '/api/recordings/undo-rename', 'take.renames.undo', 'Undo one recent rename.', {
    inputs: { id: need(str('Id of a recent rename.')) },
  }),
  write('POST', '/api/recordings/rename-chapter', 'chapter.relabel', 'Change a chapter’s label.', {
    inputs: {
      chapter: need(str('Chapter number, two digits.')),
      currentLabel: need(str('The chapter’s label now.')),
      newLabel: need(str('The new label, kebab-case.')),
    },
  }),
  read('GET', '/api/broll', 'broll.list', 'The project’s B-roll files.', { inputs: {} }),
  destroy('DELETE', '/api/broll/:filename', 'broll.discard', 'Discard a B-roll file.', {
    inputs: {},
  }),
  outside(
    'POST',
    '/api/broll-register',
    'broll.send',
    'Send an incoming take to FliStudio’s B-roll.',
    {
      inputs: {
        path: need(str('Path of the take in Incoming.')),
        name: str('Title for the B-roll.'),
        tags: list('Tags for the B-roll.'),
      },
    }
  ),

  // Sets
  read('GET', '/api/sets', 'set.list', 'The recording sets.', { inputs: {} }),
  write('POST', '/api/sets/active', 'set.activate', 'Make a recording set the active one.', {
    inputs: { set: need(str('Id of the recording set.')) },
  }),
  write('POST', '/api/sets', 'set.create', 'Create a recording set.', {
    inputs: {
      id: need(str('Id of the new set, kebab-case.')),
      title: str('Title of the set.'),
      role: oneOf(['video', 'part'], 'What the set is; video when left out.'),
    },
  }),

  // Recordings
  read('GET', '/api/recordings', 'recording.list', 'The open project’s recordings.', {
    inputs: {},
  }),
  write('POST', '/api/recordings/safe', 'recording.safe', 'Mark recordings safe.', {
    inputs: {
      files: list('Recording file names; give these or chapter.'),
      chapter: str('Every recording of this chapter, when files is left out.'),
    },
  }),
  write('POST', '/api/recordings/restore', 'recording.restore', 'Bring safe recordings back.', {
    inputs: { files: need(list('Recording file names.')) },
  }),
  write(
    'POST',
    '/api/recordings/aspect-dismiss',
    'recording.aspect.dismiss',
    'Dismiss an aspect warning.',
    { inputs: { files: need(list('Recording file names.')) } }
  ),
  write('POST', '/api/recordings/park', 'recording.park', 'Park recordings.', {
    inputs: {
      files: list('Recording file names; give these or chapter.'),
      chapter: str('Every recording of this chapter, when files is left out.'),
    },
  }),
  write('POST', '/api/recordings/unpark', 'recording.unpark', 'Unpark recordings.', {
    inputs: { files: need(list('Recording file names.')) },
  }),
  write('POST', '/api/recordings/trash', 'recording.trash', 'Move recordings to the trash.', {
    inputs: {
      files: need(list('Recording file names.')),
      dryRun: bool('true: report what would move and change nothing.'),
    },
  }),

  // Moving takes to another project of the brand
  write('POST', '/api/takes/move', 'take.move', 'Move takes to another project, with undo.', {
    inputs: {
      from: need(str('Project folder name the takes are in.')),
      to: need(str('Project folder name of the same brand to move them to.')),
      takes: need(list('Recording file names to move.')),
      place: obj(
        "{ kind: 'after' } (new chapters after the last; the default) or { kind: 'into', chapter: '01' }."
      ),
      dryRun: bool('true: answer what would move and what stays, and change nothing.'),
    },
  }),
  write('POST', '/api/takes/move/undo', 'take.move.undo', 'Put a move back, all or nothing.', {
    inputs: { moveId: str('Id of the move; the newest when left out.') },
  }),
  read('GET', '/api/takes/move/list', 'take.move.list', 'The moves on disk, newest first.', {
    inputs: { code: str('Only the moves of this project.') },
  }),

  // Segments
  write(
    'POST',
    '/api/segments/op',
    'segment.apply',
    'Replace, insert, reorder or delete segments.',
    {
      bodyType: 'server/src/utils/segmentOps.ts#SegmentOpInput',
      inputs: {
        mode: need(
          oneOf(['replace', 'insert', 'reorder', 'delete', 'send'], 'The change to make.')
        ),
        chapter: need(str('Chapter number, two digits.')),
        segment: int('Segment number, for replace, reorder and delete.'),
        before: int('Segment to insert before, for insert.'),
        source: str('Incoming take, for replace and insert.'),
        sources: list('Incoming takes in order, for send.'),
        name: str('Recording name, for insert and send; optional for replace.'),
        tags: list('Tags added to the name.'),
        direction: oneOf(['up', 'down'], 'Which way, for reorder.'),
      },
    }
  ),
  read('POST', '/api/segments/preview', 'segment.preview', 'Show what a segment change would do.', {
    bodyType: 'server/src/utils/segmentOps.ts#SegmentOpInput',
    inputs: {
      mode: need(oneOf(['replace', 'insert', 'reorder', 'delete', 'send'], 'The change to make.')),
      chapter: need(str('Chapter number, two digits.')),
      segment: int('Segment number, for replace, reorder and delete.'),
      before: int('Segment to insert before, for insert.'),
      source: str('Incoming take, for replace and insert.'),
      sources: list('Incoming takes in order, for send.'),
      name: str('Recording name, for insert and send; optional for replace.'),
      tags: list('Tags added to the name.'),
      direction: oneOf(['up', 'down'], 'Which way, for reorder.'),
    },
  }),
  write('POST', '/api/segments/undo', 'segment.undo', 'Undo a segment change.', {
    inputs: { id: str('Id of the change; the latest when left out.') },
  }),
  write('POST', '/api/segments/placeholder', 'segment.mark', 'Mark a take as a placeholder.', {
    inputs: {
      filename: need(str('Recording file name.')),
      placeholder: need(bool('true to mark it to re-record, false to clear.')),
    },
  }),
  read('GET', '/api/segments/journal', 'segment.history', 'The segment change journal.', {
    inputs: {},
  }),

  // Batch and chapter operations
  read('GET', '/api/manage/recordings-folder-path', 'edit.prep', 'The recordings folder’s path.', {
    when: ['folderOnly'],
    inputs: {},
  }),
  write('POST', '/api/manage/bulk-rename', 'recording.rename-batch', 'Rename several recordings.', {
    inputs: {
      files: need(list('Recording file names to rename.')),
      label: str('New label; give this or newLabel.'),
      newLabel: str('Older name for label.'),
      chapter: str('Move the files to this chapter.'),
      sequenceMode: oneOf(
        ['preserve', 'renumber'],
        'Keep the sequence numbers (preserve, when left out) or renumber.'
      ),
      sequenceStart: int('First number when renumbering.'),
      tags: list('Tags added to each name.'),
    },
  }),
  write('POST', '/api/manage/undo-rename', 'recording.batch.undo', 'Undo the last batch rename.', {
    inputs: {},
  }),
  write(
    'POST',
    '/api/manage/rename-chapter',
    'chapter.rename',
    'Renumber a chapter and its files.',
    {
      inputs: {
        oldChapter: need(str('Chapter number now.')),
        newChapter: need(str('Chapter number to give it.')),
      },
    }
  ),
  write('POST', '/api/manage/swap-chapters', 'chapter.swap', 'Swap two chapters.', {
    inputs: {
      chapter1: need(str('One chapter number.')),
      chapter2: need(str('The other chapter number.')),
    },
  }),
  write(
    'POST',
    '/api/manage/renumber-chapter',
    'chapter.renumber',
    'Close the gaps in a chapter’s sequence.',
    { inputs: { chapter: need(str('Chapter number, one or two digits.')) } }
  ),
  write('POST', '/api/manage/split-chapter', 'chapter.split', 'Split a chapter in two.', {
    inputs: {
      chapter: need(str('Chapter number, two digits.')),
      splitAtSequence: need(int('First sequence number of the new chapter.')),
    },
  }),
  write(
    'POST',
    '/api/manage/regen-transcripts',
    'transcript.queue-all',
    'Transcribe recordings again.',
    {
      when: ['files', 'force'],
      inputs: {
        files: list('Recording file names; every recording when left out.'),
        force: bool('true: transcribe even where a transcript exists.'),
      },
    }
  ),
  write(
    'POST',
    '/api/manage/regen-chapters',
    'chapter.previews.generate',
    'Retired: answers 410 Gone.',
    { inputs: {} }
  ),
  write(
    'POST',
    '/api/manage/regen-all',
    'chapter.previews.generate',
    'Retired: answers 410 Gone.',
    { inputs: {} }
  ),
  destroy(
    'DELETE',
    '/api/manage/delete-transcripts',
    'transcript.delete-many',
    'Delete transcripts.',
    {
      ...starred,
      inputs: { files: list('Recording file names: LEFT OUT, EVERY TRANSCRIPT IS DELETED.') },
    }
  ),
  destroy(
    'DELETE',
    '/api/manage/delete-subfolder',
    'project.subfolder.delete',
    'Delete a project subfolder.',
    {
      ...starred,
      inputs: {
        subfolder: need(
          oneOf(
            ['edit-1st', 'edit-2nd', 'final', '-trash', 's3-staging', 'inbox'],
            'Project subfolder to empty.'
          )
        ),
      },
    }
  ),

  // Transcripts
  read('GET', '/api/transcriptions', 'transcript.jobs', 'The transcription queue.', { inputs: {} }),
  read(
    'GET',
    '/api/transcriptions/status/:filename',
    'transcript.status',
    'One recording’s transcription status.',
    { inputs: {} }
  ),
  read('GET', '/api/transcriptions/transcript/:filename', 'transcript.get', 'One transcript.', {
    inputs: { format: oneOf(['txt', 'srt'], 'Which transcript file; txt when there is one.') },
  }),
  destroy(
    'DELETE',
    '/api/transcriptions/transcript/:filename',
    'transcript.delete',
    'Delete one transcript.',
    { ids: { project: 'query.project' }, inputs: {} }
  ),
  write(
    'POST',
    '/api/transcriptions/queue',
    'transcript.queue',
    'Queue a recording for transcription.',
    {
      inputs: {
        videoPath: need(str('Path of the recording.')),
        force: bool('true: transcribe even where a transcript exists.'),
      },
    }
  ),
  write(
    'POST',
    '/api/transcriptions/cancel',
    'transcript.cancel',
    'Cancel a queued transcription: one still in FliHub’s queue, or a FliTools job still queued (pass 2 included). A running one is refused with the reason.',
    { inputs: { jobId: need(str('Id of the queued job.')) } }
  ),
  write(
    'POST',
    '/api/transcriptions/queue-all',
    'transcript.queue-all',
    'Queue every pending recording.',
    {
      inputs: {
        scope: need(oneOf(['project', 'chapter'], 'Queue the whole project or one chapter.')),
        chapter: str('Chapter number, when scope is chapter.'),
      },
    }
  ),
  read(
    'GET',
    '/api/transcriptions/pending-count',
    'transcript.pending',
    'How many recordings have no transcript.',
    { inputs: {} }
  ),
  read(
    'GET',
    '/api/transcriptions/combined',
    'transcript.combined',
    'The project’s combined transcript.',
    { inputs: {} }
  ),
  read(
    'GET',
    '/api/transcriptions/chapter-status/:chapter',
    'transcript.chapter.status',
    'A chapter’s transcript status.',
    { inputs: {} }
  ),
  write(
    'POST',
    '/api/transcriptions/combine-chapter',
    'transcript.chapter.combine',
    'Combine a chapter’s transcripts.',
    { inputs: { chapter: need(str('Chapter number, two digits.')) } }
  ),

  // Project state, titles, words
  read('GET', '/api/projects/:code/state', 'project.state.get', 'A project’s notes and state.', {
    ...code,
    inputs: {},
  }),
  write('POST', '/api/projects/:code/state', 'project.state.set', 'Save a project’s state.', {
    ...code,
    inputs: { recordings: need(obj('State per recording file name.')) },
  }),
  write(
    'PATCH',
    '/api/projects/:code/state/dictionary',
    'project.dictionary.set',
    'Set a project’s dictionary.',
    { ...code, inputs: { words: need(list('The project’s dictionary; replaces the list.')) } }
  ),
  read('GET', '/api/projects/:code/words', 'words.list', 'A project’s word list.', {
    ...code,
    inputs: {},
  }),
  write('POST', '/api/projects/:code/words', 'words.add', 'Add to a project’s word list.', {
    ...code,
    inputs: {
      entry: need(
        input(
          WORD_ENTRY,
          'The word entry to remember. A name with saved mishearings is refused without heardAs: merge true keeps them, heardAs [] clears them.'
        )
      ),
    },
  }),
  destroy(
    'DELETE',
    '/api/projects/:code/words',
    'words.remove',
    'Remove from a project’s word list.',
    { ...code, inputs: { entry: need(input(WORD_REF, 'Which entry to remove.')) } }
  ),
  write('PUT', '/api/projects/:code/title', 'project.title.set', 'Set a project’s title.', {
    ...code,
    inputs: { title: need(str('The title; empty clears it.')) },
  }),
  write('PUT', '/api/projects/:code/ships', 'project.ships.set', 'Set how a project ships.', {
    ...code,
    inputs: { ships: need(oneOf(['per-project', 'per-chapter'], 'How the project ships.')) },
  }),
  write(
    'PUT',
    '/api/projects/:code/chapters/:chapter/title',
    'chapter.title.set',
    'Set a chapter’s title.',
    { ...code, inputs: { title: need(str('The title; empty clears it.')) } }
  ),

  // Projects
  read('GET', '/api/projects/next-code', 'project.next-code', 'The next free project code.', {
    inputs: {},
  }),
  write('POST', '/api/projects', 'project.create', 'Create a project.', {
    ids: { code: 'body.code' },
    requiredIds: ['code'],
    inputs: {
      ships: oneOf(
        ['per-project', 'per-chapter'],
        'How the project ships; per-project when left out.'
      ),
    },
  }),
  read('GET', '/api/projects/stats', 'project.stats', 'Statistics for every project.', {
    inputs: {},
  }),
  write('PUT', '/api/projects/:code/priority', 'project.priority.set', 'Pin or unpin a project.', {
    ...code,
    inputs: { priority: need(oneOf(['pinned', 'normal'], 'Pinned or not.')) },
  }),
  write('PUT', '/api/projects/:code/stage', 'project.stage.set', 'Set a project’s stage.', {
    ...code,
    inputs: {
      stage: need(
        oneOf(
          [
            'planning',
            'recording',
            'first-edit',
            'second-edit',
            'review',
            'ready-to-publish',
            'published',
            'archived',
            'shelved',
            'remix',
            'auto',
          ],
          'The stage; auto returns to the worked-out one.'
        )
      ),
    },
  }),
  destroy('DELETE', '/api/projects/:code', 'project.delete', 'Delete a project for good.', {
    ...starredCode,
    inputs: { confirmationCode: need(str('The project code again, to confirm.')) },
  }),
  read('GET', '/api/projects/:code/disk', 'project.disk', 'A project’s disk use.', {
    ...code,
    inputs: {},
  }),
  read(
    'POST',
    '/api/projects/disk/scan-all',
    'project.disk.scan',
    'Measure every project’s disk use.',
    { inputs: {} }
  ),
  read(
    'GET',
    '/api/projects/:code/transcript-sync',
    'project.transcript.sync',
    'Recordings against transcripts.',
    { ...code, inputs: {} }
  ),
  read('GET', '/api/projects/:code/trash', 'trash.list', 'A project’s trash.', {
    ...code,
    inputs: {},
  }),
  destroy(
    'DELETE',
    '/api/projects/:code/trash',
    'trash.empty',
    'Empty a project’s trash for good.',
    { ...starredCode, inputs: {} }
  ),
  write(
    'POST',
    '/api/projects/:code/inbox/write',
    'inbox.write',
    'Write a file into a project’s inbox.',
    {
      ...code,
      inputs: {
        subfolder: need(oneOf(['raw', 'dataset', 'presentation'], 'Inbox subfolder.')),
        filename: need(str('File name to write.')),
        content: need(str('The file’s text.')),
      },
    }
  ),

  // Chapter check and final video
  read('GET', '/api/projects/:code/final', 'project.final.get', 'The project’s final video.', {
    ...code,
    inputs: {},
  }),
  read('GET', '/api/projects/:code/chapters', 'chapter.timestamps.get', 'Chapter timestamps.', {
    ...code,
    inputs: {},
  }),
  read(
    'POST',
    '/api/projects/:code/chapters/verify',
    'chapter.timestamps.verify',
    'Check chapter timestamps.',
    {
      ...code,
      bodyType: 'shared/types.ts#ChapterVerifyRequest',
      inputs: {
        chapter: need(int('Chapter number.')),
        name: need(str('Chapter name.')),
        transcriptSnippet: str('Start of the chapter’s transcript.'),
        currentMatch: obj('The match so far: timestamp, confidence, matchedText.'),
        alternatives: input(OBJECTS, 'Other possible matches.'),
        userHint: str('Context from the person.'),
      },
    }
  ),
  read(
    'GET',
    '/api/projects/:code/chapters/overrides',
    'chapter.override.list',
    'Chapter timestamp overrides.',
    { ...code, inputs: {} }
  ),
  write(
    'POST',
    '/api/projects/:code/chapters/override',
    'chapter.override.set',
    'Override a chapter timestamp.',
    {
      ...code,
      inputs: {
        chapter: need(int('Chapter number.')),
        name: need(str('Chapter name.')),
        action: need(oneOf(['override', 'skip'], 'Set a timestamp or skip the chapter.')),
        timestamp: str('Time as m:ss or h:mm:ss, needed when action is override.'),
        reason: str('Why. Refused if left out when the saved override has one; empty clears it.'),
      },
    }
  ),
  destroy(
    'DELETE',
    '/api/projects/:code/chapters/override/:chapter/:name',
    'chapter.override.delete',
    'Remove a chapter override.',
    { ...code, inputs: {} }
  ),

  // Storage
  read('GET', '/api/projects/:code/storage-tree', 'storage.tree', 'Where a project’s files are.', {
    ...code,
    inputs: {},
  }),
  destroy(
    'POST',
    '/api/projects/:code/hold',
    'storage.hold',
    'Move a project’s heavy files to the holding drive: copy, check, then delete locally.',
    {
      ...starredCode,
      inputs: {
        dryRun: input(
          { type: 'boolean', enum: [false] },
          'Hold has no dry run: anything but false is refused.'
        ),
      },
    }
  ),
  write('POST', '/api/projects/:code/restore-held', 'storage.restore', 'Bring held files back.', {
    ...code,
    inputs: {},
  }),
  destroy(
    'POST',
    '/api/projects/:code/archive',
    'storage.archive',
    'Archive a project and remove the local copy.',
    { ...starredCode, inputs: {} }
  ),
  write(
    'POST',
    '/api/projects/:code/unarchive',
    'storage.unarchive',
    'Bring an archived project back.',
    { ...code, inputs: {} }
  ),
  destroy(
    'POST',
    '/api/projects/:code/held-archive',
    'storage.archive-held',
    'Archive a held project.',
    { ...starredCode, inputs: {} }
  ),
  read(
    'GET',
    '/api/projects/:code/storage-activity',
    'storage.activity',
    'A project’s storage log.',
    { ...code, inputs: { limit: int('Most entries to return; 10 when left out, at most 100.') } }
  ),

  // Old hold (April archive flow)
  read('GET', '/api/projects/ssd-status', 'storage.status', 'Whether the holding drive is there.', {
    inputs: {},
  }),
  read('GET', '/api/projects/:code/hold/status', 'storage.status', 'A project’s hold status.', {
    ...code,
    inputs: {},
  }),
  read(
    'GET',
    '/api/projects/archive-inventory',
    'storage.status',
    'What the holding drive holds.',
    { when: ['inventory'], inputs: {} }
  ),
  read(
    'POST',
    '/api/projects/:code/hold/verify',
    'storage.hold.verify',
    'Old flow: check a held copy.',
    { ...code, inputs: {} }
  ),
  destroy(
    'DELETE',
    '/api/projects/:code/local',
    'storage.local.delete',
    'Old flow: delete the local copy.',
    { ...starredCode, inputs: { confirmCode: need(str('The project code again, to confirm.')) } }
  ),
  write(
    'POST',
    '/api/projects/:code/hold/restore',
    'storage.hold.restore',
    'Old flow: restore a held copy.',
    { ...code, inputs: {} }
  ),
  destroy(
    'DELETE',
    '/api/projects/:code/holding',
    'storage.holding.delete',
    'Old flow: delete the held copy.',
    { ...starredCode, inputs: { confirmCode: need(str('The project code again, to confirm.')) } }
  ),
  write(
    'POST',
    '/api/projects/batch-offload',
    'storage.batch.offload',
    'Old flow: hold several projects.',
    { inputs: { projects: need(list('Project codes, at least one.')) } }
  ),
  destroy(
    'POST',
    '/api/projects/batch-delete-local',
    'storage.batch.delete-local',
    'Old flow: delete several local copies.',
    { ...starred, inputs: { projects: need(list('Project codes, at least one.')) } }
  ),

  // Assets
  read('GET', '/api/assets/incoming', 'asset.incoming.list', 'Images waiting to be assigned.', {
    inputs: {},
  }),
  destroy(
    'DELETE',
    '/api/assets/incoming/:encodedPath',
    'asset.incoming.delete',
    'Delete a waiting image.',
    { inputs: {} }
  ),
  write(
    'POST',
    '/api/assets/clipboard/incoming',
    'asset.incoming.paste',
    'Paste an image into the waiting list.',
    { inputs: { imageData: need(str('The image as a base64 data URL.')) } }
  ),
  read('GET', '/api/assets/images', 'asset.list', 'The project’s images.', { inputs: {} }),
  read('GET', '/api/assets/next-image-order', 'asset.order.next', 'The next image number.', {
    inputs: { chapter: need(str('Chapter number.')), sequence: need(str('Sequence number.')) },
  }),
  write('POST', '/api/assets/assign', 'asset.assign', 'Assign an image to a recording.', {
    inputs: {
      sourcePath: need(str('Path of the waiting image.')),
      chapter: need(str('Chapter number, two digits.')),
      sequence: need(str('Sequence number.')),
      imageOrder: need(str('Image number, one digit.')),
      label: need(str('Image label, kebab-case.')),
      variant: need(
        input(
          { type: ['string', 'null'] },
          'A single letter, or null for none; leaving it out is refused.'
        )
      ),
    },
  }),
  write('POST', '/api/assets/clipboard/assign', 'asset.paste', 'Paste an image and assign it.', {
    inputs: {
      imageData: need(str('The image as a base64 data URL.')),
      chapter: need(str('Chapter number, two digits.')),
      sequence: need(str('Sequence number.')),
      imageOrder: need(str('Image number, one digit.')),
      label: need(str('Image label, kebab-case.')),
      variant: str('A single letter.'),
    },
  }),
  destroy('DELETE', '/api/assets/images/:filename', 'asset.delete', 'Delete an image.', {
    inputs: {},
  }),
  read('GET', '/api/assets/prompt/:filename', 'asset.prompt.get', 'An image’s prompt.', {
    inputs: {},
  }),
  write('POST', '/api/assets/prompt', 'asset.prompt.save', 'Save an image prompt.', {
    inputs: {
      chapter: need(str('Chapter number, two digits.')),
      sequence: need(str('Sequence number.')),
      imageOrder: need(str('Image number, one digit.')),
      label: need(str('Image label, kebab-case.')),
      variant: need(
        input(
          { type: ['string', 'null'] },
          'A single letter, or null for none; leaving it out is refused.'
        )
      ),
      content: need(str('The prompt. Empty deletes the saved prompt.')),
    },
  }),
  destroy(
    'DELETE',
    '/api/assets/prompt/:filename',
    'asset.prompt.delete',
    'Delete an image prompt.',
    { inputs: {} }
  ),
  notVerb('GET', '/api/assets/image/:encodedPath', 'image bytes'),

  // Thumbnails
  read('GET', '/api/thumbs', 'thumb.list', 'The project’s thumbnails.', { inputs: {} }),
  write('POST', '/api/thumbs/import', 'thumb.import', 'Import thumbnails from a zip.', {
    inputs: {
      zipFilename: need(str('Zip file name in the download folder.')),
      selectedImages: need(list('One to three image names from the zip.')),
    },
  }),
  write('POST', '/api/thumbs/reorder', 'thumb.reorder', 'Reorder thumbnails.', {
    inputs: { order: need(list('Thumbnail file names in the new order.')) },
  }),
  destroy('DELETE', '/api/thumbs/:filename', 'thumb.delete', 'Delete a thumbnail.', { inputs: {} }),
  read('GET', '/api/thumbs/zips', 'thumb.zip.list', 'Thumbnail zips in the download folder.', {
    inputs: {},
  }),
  read(
    'GET',
    '/api/thumbs/zip/:filename/contents',
    'thumb.zip.contents',
    'What a thumbnail zip holds.',
    { inputs: {} }
  ),
  destroy('DELETE', '/api/thumbs/zip/:filename', 'thumb.zip.delete', 'Delete a thumbnail zip.', {
    inputs: {},
  }),
  notVerb('GET', '/api/thumbs/image/:filename', 'image bytes'),

  // Edit prep, opening things
  read('GET', '/api/edit/prep', 'edit.prep', 'What edit preparation would use.', { inputs: {} }),
  write('POST', '/api/edit/create-folder', 'edit.folder.create', 'Make one edit folder.', {
    when: ['folder'],
    inputs: {
      folder: need(
        oneOf(
          ['edit-1st', 'edit-2nd', 'edit-final'],
          'The edit folder to make; all of them when left out.'
        )
      ),
    },
  }),
  write('POST', '/api/edit/create-folders', 'edit.folder.create', 'Make the edit folders.', {
    inputs: {},
  }),
  outside('POST', '/api/system/open-folder', 'system.folder.open', 'Open a folder on this Mac.', {
    ids: { code: 'body.projectCode' },
    inputs: {
      folder: need(
        oneOf(
          [
            'ecamm',
            'downloads',
            'recordings',
            'safe',
            'trash',
            'images',
            'thumbs',
            'transcripts',
            'project',
            'final',
            's3Staging',
            's3Prep',
            's3Post',
            'inbox',
          ],
          'Which folder.'
        )
      ),
    },
  }),
  outside('POST', '/api/system/open-file', 'system.file.open', 'Open a project file on this Mac.', {
    inputs: {
      subfolder: need(str('Inbox subfolder, or "(root)".')),
      filename: need(str('File name in it.')),
    },
  }),
  outside(
    'POST',
    '/api/system/open-file-by-path',
    'system.file.open',
    'Open a file on this Mac by its path.',
    { when: ['filePath'], inputs: { filePath: need(str('Path of a file FliHub manages.')) } }
  ),
  read('GET', '/api/system/path-exists', 'system.path.exists', 'Whether a path exists.', {
    inputs: { path: need(str('The path to look for.')) },
  }),

  // POEM
  read('GET', '/api/poem-wui/status', 'poem.status', 'Whether the project can be sent on.', {
    inputs: {},
  }),
  outside('POST', '/api/poem-wui/send', 'poem.send', 'Send the transcript to POEM.', {
    inputs: {},
  }),
  outside(
    'POST',
    '/api/poem-wui/resume',
    'poem.resume',
    'Load the saved workflow back into POEM.',
    { inputs: {} }
  ),
  read('GET', '/api/poem-wui/brand-config', 'poem.brand.get', 'The brand’s publishing config.', {
    inputs: {},
  }),
  write(
    'POST',
    '/api/poem-wui/brand-config',
    'poem.brand.set',
    'Save the brand’s publishing config.',
    {
      bodyType: 'client/src/hooks/useConfigApi.ts#BrandConfigRaw',
      inputs: {
        brand: input(
          { type: 'object' },
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Who the brand is.'
        ),
        socialLinks: input(
          { type: 'object' },
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Links.'
        ),
        ctas: input(
          { type: 'object' },
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Calls to action.'
        ),
        affiliates: input(
          OBJECTS,
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Affiliate links.'
        ),
        descriptionTemplate: input(
          { type: 'object' },
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Fixed description text.'
        ),
        playlists: input(
          { type: 'object' },
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Playlists.'
        ),
        _meta: input(
          { type: 'object' },
          'REPLACES THE SAVED CONFIG; refused if a saved block is left out: Notes about the file.'
        ),
      },
    }
  ),
  read('GET', '/api/poem-wui/chapter-data', 'poem.chapters.get', 'Chapters for publishing.', {
    inputs: {},
  }),

  // MicCheck
  write('POST', '/api/miccheck/session/start', 'miccheck.start', 'Start a microphone check.', {
    inputs: {
      device: need(input(MIC_DEVICE, 'The microphone being checked.')),
      projectCode: str('Project code; the open project when left out.'),
      workletVersion: str('Version of the meter worklet.'),
      constraints: obj('Audio constraints asked for.'),
    },
  }),
  write(
    'POST',
    '/api/miccheck/session/:id/event',
    'miccheck.event',
    'Note an event in a microphone check.',
    {
      ...session,
      inputs: {
        kind: need(str('Kind of event.')),
        label: need(str('What happened.')),
        t: int('Time of the event.'),
        deltaDb: num('Change in level, dB.'),
      },
    }
  ),
  write(
    'POST',
    '/api/miccheck/session/:id/room-reference',
    'miccheck.room-reference',
    'Set the room noise reference.',
    { ...session, inputs: { lufs: num('Room noise level, LUFS.') } }
  ),
  write(
    'POST',
    '/api/miccheck/session/:id/finish',
    'miccheck.finish',
    'Finish a microphone check.',
    {
      ...session,
      inputs: {
        probe: obj('Result of the microphone probe.'),
        constraints: obj('Audio constraints in force.'),
        not_measured: input(OBJECTS, 'What could not be measured: metric and reason.'),
      },
    }
  ),
  destroy(
    'POST',
    '/api/miccheck/session/abandon',
    'miccheck.abandon',
    'Abandon the running microphone check.',
    { inputs: {} }
  ),
  read('GET', '/api/query/miccheck/live', 'miccheck.live', 'The running microphone check.', {
    inputs: {},
  }),
  read(
    'GET',
    '/api/query/miccheck/sessions',
    'miccheck.sessions.list',
    'Finished microphone checks.',
    { inputs: { limit: int('Most checks to return; 50 when left out, at most 200.') } }
  ),
  read(
    'GET',
    '/api/query/miccheck/sessions/:id',
    'miccheck.sessions.get',
    'One microphone check report.',
    { ...session, inputs: {} }
  ),
  notVerb('POST', '/api/miccheck/session/:id/tick', 'the one-a-second mic sample'),

  // Read query API (any project)
  read(
    'GET',
    '/api/query/projects/resolve',
    'project.resolve',
    'Find a project from a code or name.',
    { inputs: { q: need(str('Start of a project code or name.')) } }
  ),
  read('GET', '/api/query/projects', 'project.list', 'The projects.', {
    inputs: {
      filter: oneOf(['pinned'], 'Only pinned projects.'),
      stage: str('Only projects at this stage.'),
      recent: int('Only the latest N.'),
      format: oneOf(['text'], '"text" for a plain-text report instead of JSON.'),
    },
  }),
  read('GET', '/api/query/projects/:code', 'project.get', 'One project.', {
    ...code,
    inputs: { format: oneOf(['text'], '"text" for a plain-text report instead of JSON.') },
  }),
  read(
    'GET',
    '/api/query/projects/:code/export',
    'project.export',
    'A project’s data in one answer.',
    {
      ...code,
      inputs: {
        include: str(
          'Comma list of project, recordings, transcripts, chapters, images; all when left out.'
        ),
        format: oneOf(['text'], '"text" for a plain-text report instead of JSON.'),
      },
    }
  ),
  read('GET', '/api/query/projects/:code/recordings', 'recording.list', 'A project’s recordings.', {
    ...code,
    inputs: {
      chapter: str('Only this chapter.'),
      'missing-transcripts': bool('true: only those with no transcript.'),
      format: oneOf(['text'], '"text" for a plain-text report instead of JSON.'),
    },
  }),
  read('GET', '/api/query/projects/:code/images', 'asset.list', 'A project’s images.', {
    ...code,
    inputs: {
      chapter: str('Only this chapter.'),
      format: oneOf(['text'], '"text" for a plain-text report instead of JSON.'),
    },
  }),
  read(
    'GET',
    '/api/query/projects/:code/transcript/text',
    'transcript.combined',
    'A project’s transcript as text.',
    { ...code, inputs: {} }
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts',
    'transcript.list',
    'A project’s transcripts.',
    {
      ...code,
      inputs: {
        chapter: str('Only this chapter.'),
        segments: str('Comma list of sequence numbers.'),
        include: oneOf(['content'], 'Send the text too.'),
        format: oneOf(['text'], '"text" for a plain-text report instead of JSON.'),
      },
    }
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts/:recording',
    'transcript.get',
    'One transcript of a project.',
    { ...code, inputs: {} }
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts/:recording/srt',
    'transcript.srt',
    'A recording’s captions.',
    { ...code, inputs: {} }
  ),
  read(
    'GET',
    '/api/query/projects/:code/transcripts/chapters/:chapterName/srt',
    'transcript.srt',
    'A chapter’s captions.',
    { ...code, inputs: {} }
  ),
  read('GET', '/api/query/projects/:code/chapters', 'chapter.list', 'A project’s chapters.', {
    ...code,
    inputs: { format: oneOf(['text'], '"text" for a plain-text report instead of JSON.') },
  }),
  read('GET', '/api/query/projects/:code/inbox', 'inbox.list', 'A project’s inbox.', {
    ...code,
    inputs: {},
  }),
  read(
    'GET',
    '/api/query/projects/:code/inbox/:subfolder/:filename',
    'inbox.get',
    'One inbox file.',
    { ...code, inputs: {} }
  ),

  // Legacy chapter videos (creation is gone)
  read('GET', '/api/chapters/config', 'chapter.previews.config.get', 'Retired setting.', {
    inputs: {},
  }),
  write(
    'PUT',
    '/api/chapters/config',
    'chapter.previews.config.set',
    'Retired: answers 410 Gone.',
    { inputs: {} }
  ),
  write(
    'POST',
    '/api/chapters/generate',
    'chapter.previews.generate',
    'Retired: answers 410 Gone.',
    { inputs: {} }
  ),
  read(
    'GET',
    '/api/chapters/status',
    'chapter.previews.status',
    'Chapter preview videos already made.',
    { inputs: {} }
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
