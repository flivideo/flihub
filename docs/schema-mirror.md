# Schema mirror

> Generated from the code, not written about it. Do not hand-edit — every line below is anchored to a `file:line` and is re-derived on every run. `verify_mirror.py` fails when this page no longer matches its JSON. To record a gap the extractor cannot find, use `docs/schema-mirror.known-gaps.json`.

- **stack** `typescript` · **extractor** `extract_typescript.py`
- **commit** `b18ce1705c99` · **generated** 2026-12-28T12:40:36+00:00
- **scope** include `*.ts`, `*.tsx` · exclude `*.test.ts`, `*.test.tsx`, `*.spec.ts`, `*.spec.tsx`, `*.stories.tsx`, `*.config.ts`, `*/test/*`, `*/tests/*`, `*/__tests__/*`, `*/e2e/*`, `*/__mocks__/*`, `*/fixtures/*`, `*.d.ts`, `*/dist/*`, `*/build/*`, `*/out/*`
- **zod bound** in 3 file(s) by a direct import, 0 through a re-export, 0 by call shape only

| shapes | declared sets | derived sets | gaps | declared but not read | findings |
|---|---|---|---|---|---|
| 413 | 114 | 18 | 3 | 68 | 18 |

> **Read the gaps, the census and the never-read list before trusting the shape.** Derived sets have no declaring symbol and will drift silently. Gaps are things this mirror could not reach — they are not absences in the code.

## Index

Top-level entries by file, with the line each is declared on. Search the page for the name.

- `client/src/App.tsx` — `ViewTab` (set) :54 · `NamingState` :99
- `client/src/components/ApiExplorer.tsx` — `ParamValues` :14 · `ApiResponse` :19 · `ApiExplorerProps` :27
- `client/src/components/AssetsPage.tsx` — `VariantOption` (set) :29 · `PairedAsset` :32 · `ThumbnailSize` (set) :45 · `AssignmentState` :77 · `stored (membership)` (set) :209 · `stored (membership) #2` (set) :217 · `ImageCardProps` :1376
- `client/src/components/ChapterContextPanel.tsx` — `ChapterContextPanelProps` :6 · `ChapterSummary` :10
- `client/src/components/ChapterHelpPanel.tsx` — `HelpSectionProps` :166
- `client/src/components/ChapterPanel.tsx` — `ChapterInfo` :6 · `ChapterPanelProps` :14
- `client/src/components/ClipboardPasteModal.tsx` — `ClipboardPasteModalProps` :4
- `client/src/components/ConfigPanel.tsx` — `PathExistsStatus` (set) :19 · `ConfigTab` (set) :218 · `ConfigPanelProps` :250 · `preset (branching)` (set) :844
- `client/src/components/ConnectionIndicator.tsx` — `ConnectionState` (set) :3 · `ConnectionIndicatorProps` :5
- `client/src/components/ContextRefusedBanner.tsx` — `ContextRefusedBannerProps` :5
- `client/src/components/DeveloperDrawer.tsx` — `DeveloperDrawerProps` :29 · `FileTab` (set) :34
- `client/src/components/DiscardModal.tsx` — `DiscardModalProps` :3
- `client/src/components/FileCard.tsx` — `FileCardProps` :14
- `client/src/components/HeaderDropdown.tsx` — `DropdownItem` :6 · `HeaderDropdownProps` :13
- `client/src/components/HoldDeleteModal.tsx` — `HoldDeleteModalProps` :9
- `client/src/components/ImagePreviewOverlay.tsx` — `LegacyPreviewImage` :6 · `ImagePreviewOverlayProps` :13
- `client/src/components/InboxPage.tsx` — `VIEWABLE_EXTENSIONS` (set) :19 · `SelectedFile` :55
- `client/src/components/IncomingVideoModal.tsx` — `IncomingVideoModalProps` :17
- `client/src/components/ManagePanel.tsx` — `ChapterGroup` :33 · `ActiveTool` (set) :87 · `ManagePanelProps` :89
- `client/src/components/MicCheckSnapshot.tsx` — `Phase` (set) :35 · `VerdictRowData` :41
- `client/src/components/NamingControls.tsx` — `NamingControlsProps` :29
- `client/src/components/NewProjectForm.tsx` — `NewProjectFormProps` :15
- `client/src/components/ProjectDeleteModal.tsx` — `ProjectDeleteModalProps` :8
- `client/src/components/ProjectDrawer.tsx` — `ProjectDrawerProps` :38
- `client/src/components/ProjectListToolbar.tsx` — `ProjectListToolbarProps` :32
- `client/src/components/ProjectStatsPopup.tsx` — `Props` :17
- `client/src/components/ProjectsPanel.tsx` — `ProjectsPanelProps` :36
- `client/src/components/RecentlyNamedStrip.tsx` — `RecentlyNamedStripProps` :14
- `client/src/components/RecordingVideoModal.tsx` — `RecordingVideoModalProps` :17
- `client/src/components/RecordingsView.tsx` — `ChapterGroup` :57 · `ChapterGroupWithTiming` :66
- `client/src/components/SendSeveralBar.tsx` — `SendSeveralBarProps` :5
- `client/src/components/ThumbsPage.tsx` — `ThumbnailSize` (set) :24 · `PreviewData` :34
- `client/src/components/TranscriptModal.tsx` — `TranscriptContentResponseExtended` :11 · `TranscriptModalProps` :21
- `client/src/components/TranscriptSyncModal.tsx` — `Props` :7
- `client/src/components/TranscriptSyncPanel.tsx` — `HighlightMode` (set) :16 · `Props` :18
- `client/src/components/TranscriptionProgressBar.tsx` — `TranscriptionProgressBarProps` :7
- `client/src/components/TranscriptionsPage.tsx` — `status (switch)` (set) :333
- `client/src/components/VideoTranscriptModal.tsx` — `VideoTranscriptModalProps` :9 · `CombinedTranscriptResponse` :13
- `client/src/components/WatchPage.tsx` — `VideoSize` (set) :56 · `ChapterGroup` :82 · `VideoMeta` :158
- `client/src/components/shared/BatchToolbar.tsx` — `BatchToolbarProps` :12 · `PopoverType` (set) :26
- `client/src/components/shared/ConfirmationModal.tsx` — `ConfirmationModalProps` :8
- `client/src/components/shared/DictionaryQuickAdd.tsx` — `DictionaryQuickAddProps` :5
- `client/src/components/shared/EditableFileRow.tsx` — `EditableFileRowProps` :19
- `client/src/components/shared/ErrorMessage.tsx` — `ErrorMessageProps` :1
- `client/src/components/shared/FileViewerModal.tsx` — `FileViewerModalProps` :18
- `client/src/components/shared/InlineTitle.tsx` — `InlineTitleProps` :5
- `client/src/components/shared/LoadingSpinner.tsx` — `LoadingSpinnerProps` :1
- `client/src/components/shared/OpenFolderButton.tsx` — `OpenFolderButtonProps` :4
- `client/src/components/shared/PageContainer.tsx` — `PageContainerProps` :3
- `client/src/components/shared/PageHeader.tsx` — `PageHeaderProps` :3
- `client/src/components/shared/PlayPauseButton.tsx` — `PlayPauseButtonProps` :4
- `client/src/components/shared/PreviewPanel.tsx` — `PreviewChange` :8 · `PreviewPanelProps` :15
- `client/src/components/shared/RecordingDelete.tsx` — `Pending` :22
- `client/src/components/shared/SegmentControls.tsx` — `SegmentControlsProps` :10
- `client/src/components/shared/SelectionBadge.tsx` — `SelectionBadgeProps` :11
- `client/src/components/shared/SizeToggle.tsx` — `SizeToggleProps` :3
- `client/src/components/shared/SlideOutDrawer.tsx` — `SlideOutDrawerProps` :10
- `client/src/components/shared/SpeedControl.tsx` — `SpeedControlProps` :8
- `client/src/components/shared/SplitMarker.tsx` — `SplitMarkerProps` :8
- `client/src/components/shared/StoragePanel.tsx` — `StoragePanelProps` :43
- `client/src/components/shared/ToolsSidebar.tsx` — `ToolsSidebarProps` :13 · `ToolButtonProps` :81
- `client/src/components/shared/UndoToast.tsx` — `UndoToastProps` :10
- `client/src/components/shared/VideoControlsBar.tsx` — `VIDEO_SIZES` (set) :14 · `VideoControlsBarProps` :17
- `client/src/components/shared/VideoPlayerModal.tsx` — `VideoSize` (set) :21 · `VideoPlayerModalProps` :23
- `client/src/components/shared/storage/StorageActions.tsx` — `StorageActionsProps` :19 · `PopoverName` (set) :35
- `client/src/components/shared/storage/StorageActivityFeed.tsx` — `StorageActivityFeedProps` :14
- `client/src/components/shared/storage/StorageStateHeader.tsx` — `Props` :5
- `client/src/components/shared/storage/StorageTree.tsx` — `Props` :14
- `client/src/hooks/useAssetApi.ts` — `ClipboardAssignRequest` :182
- `client/src/hooks/useBestTake.ts` — `BestTakeResult` :5
- `client/src/hooks/useBrandsApi.ts` — `BrandInfo` :5
- `client/src/hooks/useBrollApi.ts` — `BrollFile` :6 · `BrollRegisterRequest` :35 · `BrollRegisterResponse` :40
- `client/src/hooks/useConfigApi.ts` — `WatcherInfo` :52 · `BrandConfigAffiliate` :66 · `BrandConfigRaw` :71
- `client/src/hooks/useEditApi.ts` — `PrepData` :16
- `client/src/hooks/useMicAnalyser.ts` — `MicStatus` (set) :54 · `MicMode` (set) :61 · `MicMetrics` :63 · `ConstraintReport` :75 · `DeviceChoice` :86 · `MicError` :91 · `ProbeVerdict` (set) :99 · `ProbeResult` :101
- `client/src/hooks/useOpenFolder.ts` — `OpenFolderOptions` :9
- `client/src/hooks/usePoemWuiApi.ts` — `AwbJsonInfo` :6 · `FliHubChapter` :14 · `PoemWuiStatus` :20 · `SendResult` :36
- `client/src/hooks/usePolledQuery.ts` — `Options` :18
- `client/src/hooks/useProjectsApi.ts` — `NextCodeResponse` :286
- `client/src/hooks/useRecordingsApi.ts` — `TrashArtifact` :68 · `TrashPreviewItem` :76 · `TrashRecordingsResponse` :82
- `client/src/hooks/useSegmentsApi.ts` — `SegmentOpRequest` :6 · `SegmentOpResult` :27 · `SegmentOpPreview` :39
- `client/src/hooks/useShiftHover.ts` — `ImagePreview` :3 · `TextPreview` :11 · `PreviewContent` :17 · `PreviewState` :19 · `UseShiftHoverReturn` :32
- `client/src/hooks/useThumbsApi.ts` — `ThumbInfo` :6 · `ZipInfo` :14 · `ZipImagePreview` :22
- `client/src/hooks/useVideoAspect.ts` — `UseVideoAspectReturn` :14
- `client/src/hooks/useVideoPlayback.ts` — `UseVideoPlaybackOptions` :26 · `UseVideoPlaybackReturn` :33
- `client/src/utils/fileActions.ts` — `TrashResult` :3 · `DiscardResult` :9
- `client/src/utils/formatting.ts` — `TimeFormatStyle` (set) :52
- `client/src/utils/micGrading.ts` — `Grade` (set) :22 · `Reading` :24 · `LoudnessInput` :73 · `PeakInput` :142 · `ClipInput` :192
- `client/src/utils/micTrajectory.ts` — `Direction` (set) :33 · `SparkPoint` :35 · `ChangeEvent` :40 · `TrajectoryReading` :47 · `PendingStep` :62
- `client/src/utils/micZones.ts` — `ZoneKind` (set) :12 · `TrackZone` :14 · `TrackSpec` :20
- `client/src/utils/projectFilters.ts` — `FilterOptions` :11 · `activePreset (branching)` (set) :39
- `client/src/utils/segmentLanding.ts` — `LandsAs` :6 · `LandingOption` :11
- `client/src/utils/srt.ts` — `SrtEntry` :10 · `TimedWord` :20
- `client/src/utils/transcriptionCancel.ts` — `CancelState` :6
- `server/src/WatcherManager.ts` — `WatcherConfig` :19
- `server/src/config/configManager.ts` — `ConfigSaveResult` :72
- `server/src/config/env.ts` — `envSchema` :5
- `server/src/door/busy.ts` — `BusyItem` :19 · `BusyTracker` :39
- `server/src/door/describe.ts` — `DoorIdentity` :75
- `server/src/door/dispatch.ts` — `RouteRequest` :15 · `Answer` :98 · `RestBody` :144
- `server/src/door/router.ts` — `DoorDeps` :8
- `server/src/events/routeTable.ts` — `Method` (set) :12 · `Effect` (set) :13 · `ID_PATTERNS` (set) :16 · `Input` :34 · `Route` :41 · `NotVerb` :69
- `server/src/events/seam.ts` — `CallContext` :70 · `FlihubEvents` :117
- `server/src/routes/assets.ts` — `IMAGE_EXTENSIONS` (set) :30
- `server/src/routes/index.ts` — `RecentRename` :59
- `server/src/routes/projects.ts` — `priority (membership)` (set) :148
- `server/src/routes/query/recordings.ts` — `UnifiedRecording` :20
- `server/src/routes/system.ts` — `platform (switch)` (set) :58
- `server/src/routes/thumbs.ts` — `IMAGE_EXTENSIONS` (set) :11 · `ThumbInfo` :55 · `ZipInfo` :63 · `ZipImagePreview` :71
- `server/src/routes/transcriptions.ts` — `Pass2Watch` :41 · `FollowOptions` :50 · `scope (membership)` (set) :890
- `server/src/routes/video.ts` — `folder (branching)` (set) :98 · `ext (membership)` (set) :178 · `ext (membership) #2` (set) :264
- `server/src/scripts/scanProjects.ts` — `DiscrepancyType` (set) :30 · `DiscrepancySeverity` (set) :31 · `Discrepancy` :33 · `ProjectScanResult` :44 · `ScanSummary` :51
- `server/src/utils/archiveInventory.ts` — `BuildArchiveRowOpts` :82
- `server/src/utils/aspectCheck.ts` — `Size` :18 · `AspectCheckDeps` :145
- `server/src/utils/brands.ts` — `BrandInfo` :13 · `BrandsFileEntry` :23
- `server/src/utils/brollRegister.ts` — `BrollRefusal` (set) :14 · `BrollRegisterInput` :23 · `BrollRegisterOk` :33 · `BrollRegisterFail` :43 · `BrollRegisterResult` :48
- `server/src/utils/chapterExtraction.ts` — `SrtSegment` :31 · `ChapterInfo` :40 · `MatchResult` :264 · `InternalChapterResult` :549
- `server/src/utils/chapterMove.ts` — `MoveCandidate` :12
- `server/src/utils/chapterRecording.ts` — `SegmentInfo` :14 · `ChapterSegments` :23
- `server/src/utils/diskUtils.ts` — `NodeDirent` :39
- `server/src/utils/finalMedia.ts` — `FinalMediaLocation` (set) :16 · `FinalVideoInfo` :19 · `FinalSrtInfo` :27 · `AdditionalSegment` :34 · `FinalMediaResponse` :40
- `server/src/utils/flitoolsClient.ts` — `TranscriptHealth` :25 · `FlitoolsJobView` :31 · `FlitoolsFailure` (set) :57 · `FlitoolsClient` :69 · `FlitoolsCancelResult` :84 · `RunOptions` :159
- `server/src/utils/loopback.ts` — `LOOPBACK_HOSTS` (set) :13
- `server/src/utils/micCheckStore.ts` — `StartSessionInput` :57 · `FinishSessionInput` :264
- `server/src/utils/nextProjectCode.ts` — `SeriesCode` :21 · `NextCodeResult` :71
- `server/src/utils/openContext.ts` — `ContextDeps` :46 · `ApplyResult` :57 · `Resolution` :64
- `server/src/utils/projectState.ts` — `ProjectLevelField` (set) :103
- `server/src/utils/projectStats.ts` — `ProjectStatsRaw` :51 · `GetProjectStatsOptions` :99
- `server/src/utils/recordingArtifacts.ts` — `ArtifactKind` (set) :15 · `RecordingArtifact` :17
- `server/src/utils/reporters.ts` — `ProjectSummary` :26 · `ProjectDetail` :43 · `Recording` :71 · `Transcript` :83 · `Chapter` :93 · `Image` :103 · `ExportData` :406
- `server/src/utils/responses.ts` — `ErrorResponse` :14
- `server/src/utils/s3Utils.ts` — `MigrationActions` :8
- `server/src/utils/safeDelete.ts` — `SafeDeleteRule` :8 · `SafeDeleteResult` :17
- `server/src/utils/safeMigration.ts` — `MigrationResult` :17
- `server/src/utils/scanning.ts` — `ProjectTimestamps` :87 · `ProjectIndicators` :163
- `server/src/utils/segmentOps.ts` — `SegmentOpInput` :39 · `BlockerKind` (set) :61 · `Blocker` :71 · `Step` :87 · `JournalEntry` :92 · `Journal` :114 · `SegmentOpDeps` :119 · `Take` :127 · `Plan` :260 · `Prepared` :658 · `SegmentOpPreview` :770
- `server/src/utils/soundHoles.ts` — `SoundHoleDeps` :153
- `server/src/utils/storageActivityLog.ts` — `ReadStorageActivityOpts` :40
- `server/src/utils/storageTree.ts` — `HEAVY_SUBFOLDERS` (set) :23 · `GetStorageTreeOpts` :283
- `server/src/utils/telemetry.ts` — `TranscriptionLogEntry` :19
- `server/src/utils/transcriptFollow.ts` — `TakeRename` :22
- `shared/apiRegistry.ts` — `HttpMethod` (set) :6 · `ParameterType` (set) :7 · `DataType` (set) :8 · `ApiParameter` :10 · `ApiEndpoint` :22
- `shared/contextSchemas.ts` — `NonEmpty` :9 · `OpenContextArgSchema` (set) :11 · `HubContextSchema` :18 · `ContextRefusalSchema` :48 · `OpenContextStateSchema` :55
- `shared/naming.ts` — `ParsedRecording` :159 · `ParsedImageAsset` :165 · `ParseOptions` :180
- `shared/paths.ts` — `ProjectPaths` :116
- `shared/types.ts` — `MachineRole` (set) :4 · `FileInfo` :6 · `SoundHole` :19 · `SoundHoleCheck` :27 · `ProjectAspectValue` (set) :38 · `AspectCheck` :39 · `ChapterFilter` :53 · `CommonName` :59 · `Config` :66 · `DiskSizeData` :96 · `TrashSummaryResponse` :115 · `DiskThresholdConfig` :127 · `DiskThresholds` :134 · `DiskThresholdLevel` (set) :145 · `HoldLocation` (set) :148 · `HoldVerification` :151 · `HoldStatus` :160 · `ArchiveState` (set) :173 · `ArchiveRow` :175 · `ArchiveInventoryResponse` :190 · `StorageState` (set) :199 · `StorageClassification` (set) :200 · `StorageLocation` (set) :201 · `StorageTreeNode` :203 · `StorageTreeSizes` :212 · `StorageTreePaths` :220 · `StorageTreeResponse` :226 · `StorageMutationResponse` :242 · `StorageActivityAction` (set) :251 · `StorageActivityEntry` :253 · `StorageActivityResponse` :260 · `HoldOperationResult` :267 · `RenameRequest` :275 · `RenameResponse` :284 · `SuggestedNaming` :297 · `ProjectInfo` :305 · `ProjectPriority` (set) :313 · `ProjectStage` (set) :316 · `TranscriptSyncStatus` :360 · `TranscriptSyncResponse` :367 · `ProjectStats` :376 · `RecordingFile` :425 · `ImageInfo` :445 · `ImageAsset` :456 · `AssignImageRequest` :470 · `AssignImageResponse` :480 · `NextImageOrderResponse` :488 · `PromptAsset` :496 · `SavePromptRequest` :512 · `SavePromptResponse` :522 · `LoadPromptResponse` :532 · `ServerToClientEvents` :543 · `ClientToServerEvents` :590 · `TranscriptionStatus` (set) :595 · `TranscriptionJob` :598 · `FlitoolsJobRef` :619 · `Pass2JobView` :626 · `TranscriptionCancelResponse` :635 · `TranscriptHealth` :647 · `TranscriptionsResponse` :659 · `TranscriptionStatusResponse` :668 · `TranscriptContentResponse` :682 · `FileContentResponse` :688 · `FinalMediaLocation` (set) :697 · `FinalVideoInfo` :699 · `FinalSrtInfo` :707 · `AdditionalSegment` :714 · `FinalMediaResponse` :720 · `ChapterMatchStatus` (set) :728 · `ChapterMatchCandidate` :731 · `ChapterMatch` :739 · `ChaptersResponse` :754 · `ChapterVerifyRequest` :770 · `ChapterVerifyResponse` :785 · `ChapterOverride` :800 · `SetChapterOverrideRequest` :811 · `SetChapterOverrideResponse` :820 · `ChapterRecordingConfig` :827 · `ChapterRecordingRequest` :835 · `ChapterRecordingResponse` :842 · `ChapterGenerationProgress` :850 · `QueryProjectSummary` :862 · `QueryProjectDetail` :886 · `QueryRecording` :916 · `QueryTranscript` :932 · `QueryChapter` :943 · `QueryImage` :955 · `SafeResponse` :970 · `RestoreResponse` :979 · `ParkResponse` :988 · `UnparkResponse` :997 · `RenameChapterResponse` :1006 · `QueueAllResponse` :1013 · `RecentRename` :1025 · `InboxFile` :1034 · `InboxSubfolder` :1041 · `InboxResponse` :1049 · `ChapterRecordingStatusResponse` :1058 · `EnvironmentResponse` :1070 · `RecordingState` :1087 · `ChapterState` :1098 · `ProjectShips` (set) :1121 · `ProjectState` :1124 · `ProjectStateResponse` :1135 · `UpdateProjectStateRequest` :1142 · `EditManifestFile` :1151 · `EditFolderManifest` :1159 · `EditManifest` :1165 · `FolderKey` (set) :1172 · `EditFolderKey` (set) :1193 · `ManifestFileStatus` :1196 · `ManifestStatus` (set) :1204 · `ManifestStatusDetail` :1206 · `ManifestStatusResponse` :1217 · `CleanEditFolderResponse` :1225 · `RestoreEditFolderResponse` :1236 · `SplitChapterRequest` :1246 · `SplitChapterResponse` :1251 · `UndoRenameResponse` :1262 · `MicCheckMode` (set) :1280 · `MicCheckTick` :1282 · `MicCheckEventKind` (set) :1310 · `MicCheckEvent` :1325 · `MicCheckConstraints` :1334 · `MicCheckProbeVerdict` (set) :1341 · `MicCheckProbe` :1343 · `MicCheckNotMeasured` :1356 · `MicCheckDevice` :1361 · `MicCheckSummary` :1368 · `MicCheckSession` :1382 · `MicCheckSessionListEntry` :1401 · `MicCheckLiveResponse` :1422 · `RecordingSetRole` (set) :1436 · `RecordingSetSummary` :1439 · `RecordingSetsResponse` :1456 · `RecordingSetChangeResponse` :1467

## Never read by this extractor

These constructs are outside what this extractor reads **on every run, in every repo**. A page with no gaps is still partial by exactly this list.

- classes - a class's fields are never mirrored (the census lists each one)
- generic, mapped and conditional type aliases
- template-literal types, and unions that contain one
- unions of object types where a variant has no discriminator, type name or property of its own (listed as gaps where met)
- aliases of another type or value (`X = Y`), and utility-type aliases (`Pick<>`, `Omit<>`, `Record<>`)
- `keyof typeof X` / indexed-access types, unless X itself is read as a closed set
- results of `.pick` / `.omit` / `.partial` / `.required` (listed as gaps where met)
- zod schemas built inside function bodies, other than a function that returns one zod expression
- the parameterised result of a schema helper or factory call (listed as gaps where met)
- constants that are not exported (the census does not count them)
- `*.d.ts` files and build output (`dist/`, `build/`, `out/`) - excluded by default
- regex-encoded sets, JSON Schema files, and the data actually on disk

## Coverage census

**489** top-level declarations counted = **418** mirrored + **3** listed as gaps + **68** declared but not read.

Counted: every top-level interface, enum, class and type alias (exported or not) and every exported constant, in the files in scope.
Not counted, as not schema-bearing: 5 functions, 4 function types, 38 literal constants.

| file | declared | mirrored | gaps | not read |
|---|---|---|---|---|
| `client/src/App.tsx` | 3 | 2 | 0 | **1** |
| `client/src/components/MicCheckSnapshot.tsx` | 3 | 2 | 0 | **1** |
| `client/src/components/shared/ShipsSelector.tsx` | 1 | 0 | 0 | **1** |
| `client/src/config.ts` | 1 | 0 | 0 | **1** |
| `client/src/constants/queryKeys.ts` | 1 | 0 | 0 | **1** |
| `client/src/constants/stages.ts` | 2 | 0 | 0 | **2** |
| `client/src/hooks/useBrollApi.ts` | 4 | 3 | 0 | **1** |
| `client/src/hooks/useConfigApi.ts` | 4 | 3 | 0 | **1** |
| `client/src/hooks/useOpenContextApi.ts` | 1 | 0 | 0 | **1** |
| `client/src/hooks/useSetsApi.ts` | 1 | 0 | 0 | **1** |
| `client/src/hooks/useShiftHover.ts` | 6 | 5 | 0 | **1** |
| `client/src/hooks/useStorageApi.ts` | 5 | 0 | 0 | **5** |
| `client/src/hooks/useVideoAspect.ts` | 2 | 1 | 0 | **1** |
| `client/src/hooks/useVideoPlayback.ts` | 5 | 2 | 0 | **3** |
| `client/src/utils/micGrading.ts` | 6 | 5 | 0 | **1** |
| `client/src/utils/micTrajectory.ts` | 6 | 5 | 0 | **1** |
| `client/src/utils/screenPrincipal.ts` | 1 | 0 | 0 | **1** |
| `client/src/utils/transcriptionCancel.ts` | 2 | 1 | 0 | **1** |
| `server/src/WatcherManager.ts` | 2 | 1 | 0 | **1** |
| `server/src/config/configManager.ts` | 3 | 1 | 0 | **2** |
| `server/src/config/env.ts` | 2 | 0 | 0 | **2** |
| `server/src/config/logger.ts` | 2 | 0 | 0 | **2** |
| `server/src/door/busy.ts` | 3 | 2 | 0 | **1** |
| `server/src/door/describe.ts` | 3 | 1 | 1 | **1** |
| `server/src/door/dispatch.ts` | 4 | 3 | 0 | **1** |
| `server/src/events/manifest.ts` | 1 | 0 | 0 | **1** |
| `server/src/events/routeTable.ts` | 11 | 7 | 0 | **4** |
| `server/src/events/seam.ts` | 4 | 2 | 0 | **2** |
| `server/src/middleware/errorHandler.ts` | 1 | 0 | 0 | **1** |
| `server/src/routes/miccheck.ts` | 1 | 0 | 0 | **1** |
| `server/src/utils/aspectCheck.ts` | 3 | 2 | 0 | **1** |
| `server/src/utils/brollRegister.ts` | 6 | 5 | 0 | **1** |
| `server/src/utils/flitoolsClient.ts` | 7 | 6 | 0 | **1** |
| `server/src/utils/formatters.ts` | 1 | 0 | 0 | **1** |
| `server/src/utils/holdUtils.ts` | 1 | 0 | 0 | **1** |
| `server/src/utils/managedBrandConfig.ts` | 3 | 0 | 0 | **3** |
| `server/src/utils/openContext.ts` | 5 | 3 | 0 | **2** |
| `server/src/utils/poemWuiUtils.ts` | 1 | 0 | 0 | **1** |
| `server/src/utils/segmentOps.ts` | 13 | 11 | 0 | **2** |
| `shared/apiRegistry.ts` | 6 | 5 | 0 | **1** |
| `shared/constants.ts` | 2 | 0 | 0 | **2** |
| `shared/contextSchemas.ts` | 11 | 8 | 2 | **1** |
| `shared/naming.ts` | 6 | 3 | 0 | **3** |
| `shared/types.ts` | 140 | 136 | 0 | **4** |

## Closed sets — declared

One symbol states each set. Adding a member changes that symbol, so these cannot drift.

### `client/src/App.ViewTab` — `client/src/App.tsx:54-68`

*literal union type alias `ViewTab` - a single declaring symbol*

| value | declared at |
|---|---|
| `incoming` | `client/src/App.tsx:55` |
| `recordings` | `client/src/App.tsx:56` |
| `watch` | `client/src/App.tsx:57` |
| `transcriptions` | `client/src/App.tsx:58` |
| `inbox` | `client/src/App.tsx:59` |
| `assets` | `client/src/App.tsx:60` |
| `thumbs` | `client/src/App.tsx:61` |
| `export` | `client/src/App.tsx:62` |
| `b-roll` | `client/src/App.tsx:63` |
| `projects` | `client/src/App.tsx:64` |
| `config` | `client/src/App.tsx:65` |
| `mockups` | `client/src/App.tsx:66` |
| `miccheck` | `client/src/App.tsx:67` |
| `api-explorer` | `client/src/App.tsx:68` |

### `client/src/components/AssetsPage.VariantOption` — `client/src/components/AssetsPage.tsx:29`

*literal union type alias `VariantOption` - a single declaring symbol*

| value | declared at |
|---|---|
| `a` | `client/src/components/AssetsPage.tsx:29` |
| `b` | `client/src/components/AssetsPage.tsx:29` |
| `c` | `client/src/components/AssetsPage.tsx:29` |

### `client/src/components/AssetsPage.ThumbnailSize` — `client/src/components/AssetsPage.tsx:45`

*literal union type alias `ThumbnailSize` - a single declaring symbol*

| value | declared at |
|---|---|
| `S` | `client/src/components/AssetsPage.tsx:45` |
| `M` | `client/src/components/AssetsPage.tsx:45` |
| `L` | `client/src/components/AssetsPage.tsx:45` |
| `XL` | `client/src/components/AssetsPage.tsx:45` |

### `client/src/components/ConfigPanel.PathExistsStatus` — `client/src/components/ConfigPanel.tsx:19`

*literal union type alias `PathExistsStatus` - a single declaring symbol*

| value | declared at |
|---|---|
| `unknown` | `client/src/components/ConfigPanel.tsx:19` |
| `checking` | `client/src/components/ConfigPanel.tsx:19` |
| `exists` | `client/src/components/ConfigPanel.tsx:19` |
| `not-found` | `client/src/components/ConfigPanel.tsx:19` |

### `client/src/components/ConfigPanel.ConfigTab` — `client/src/components/ConfigPanel.tsx:218`

*literal union type alias `ConfigTab` - a single declaring symbol*

| value | declared at |
|---|---|
| `directories` | `client/src/components/ConfigPanel.tsx:218` |
| `names` | `client/src/components/ConfigPanel.tsx:218` |
| `collaboration` | `client/src/components/ConfigPanel.tsx:218` |
| `advanced` | `client/src/components/ConfigPanel.tsx:218` |
| `brand` | `client/src/components/ConfigPanel.tsx:218` |

### `client/src/components/ConnectionIndicator.ConnectionState` — `client/src/components/ConnectionIndicator.tsx:3`

*literal union type alias `ConnectionState` - a single declaring symbol*

| value | declared at |
|---|---|
| `connected` | `client/src/components/ConnectionIndicator.tsx:3` |
| `disconnected` | `client/src/components/ConnectionIndicator.tsx:3` |
| `reconnecting` | `client/src/components/ConnectionIndicator.tsx:3` |

### `client/src/components/DeveloperDrawer.FileTab` — `client/src/components/DeveloperDrawer.tsx:34`

*literal union type alias `FileTab` - a single declaring symbol*

| value | declared at |
|---|---|
| `project-state` | `client/src/components/DeveloperDrawer.tsx:34` |
| `config` | `client/src/components/DeveloperDrawer.tsx:34` |
| `telemetry` | `client/src/components/DeveloperDrawer.tsx:34` |

### `client/src/components/FileCard.FileCardProps.takeRank` — `client/src/components/FileCard.tsx:26`

*literal union type of `takeRank` - a single declaring symbol*

| value | declared at |
|---|---|
| `best` | `client/src/components/FileCard.tsx:26` |
| `good` | `client/src/components/FileCard.tsx:26` |

### `client/src/components/HeaderDropdown.HeaderDropdownProps.align` — `client/src/components/HeaderDropdown.tsx:16`

*literal union type of `align` - a single declaring symbol*

| value | declared at |
|---|---|
| `left` | `client/src/components/HeaderDropdown.tsx:16` |
| `right` | `client/src/components/HeaderDropdown.tsx:16` |

### `client/src/components/HoldDeleteModal.HoldDeleteModalProps.target` — `client/src/components/HoldDeleteModal.tsx:13`

*literal union type of `target` - a single declaring symbol*

| value | declared at |
|---|---|
| `local` | `client/src/components/HoldDeleteModal.tsx:13` |
| `holding` | `client/src/components/HoldDeleteModal.tsx:13` |

### `client/src/components/ManagePanel.ActiveTool` — `client/src/components/ManagePanel.tsx:87`

*literal union type alias `ActiveTool` - a single declaring symbol*

| value | declared at |
|---|---|
| `regen` | `client/src/components/ManagePanel.tsx:87` |
| `gling-edit` | `client/src/components/ManagePanel.tsx:87` |
| `awb` | `client/src/components/ManagePanel.tsx:87` |
| `storage` | `client/src/components/ManagePanel.tsx:87` |

### `client/src/components/MicCheckSnapshot.Phase` — `client/src/components/MicCheckSnapshot.tsx:35`

*literal union type alias `Phase` - a single declaring symbol*

| value | declared at |
|---|---|
| `idle` | `client/src/components/MicCheckSnapshot.tsx:35` |
| `testing` | `client/src/components/MicCheckSnapshot.tsx:35` |
| `verdict` | `client/src/components/MicCheckSnapshot.tsx:35` |

### `client/src/components/ThumbsPage.ThumbnailSize` — `client/src/components/ThumbsPage.tsx:24`

*literal union type alias `ThumbnailSize` - a single declaring symbol*

| value | declared at |
|---|---|
| `S` | `client/src/components/ThumbsPage.tsx:24` |
| `M` | `client/src/components/ThumbsPage.tsx:24` |
| `L` | `client/src/components/ThumbsPage.tsx:24` |
| `XL` | `client/src/components/ThumbsPage.tsx:24` |

### `client/src/components/TranscriptModal.TranscriptContentResponseExtended.activeFormat` — `client/src/components/TranscriptModal.tsx:18`

*literal union type of `activeFormat` - a single declaring symbol*

| value | declared at |
|---|---|
| `txt` | `client/src/components/TranscriptModal.tsx:18` |
| `srt` | `client/src/components/TranscriptModal.tsx:18` |

### `client/src/components/TranscriptSyncPanel.HighlightMode` — `client/src/components/TranscriptSyncPanel.tsx:16`

*literal union type alias `HighlightMode` - a single declaring symbol*

| value | declared at |
|---|---|
| `word` | `client/src/components/TranscriptSyncPanel.tsx:16` |
| `phrase` | `client/src/components/TranscriptSyncPanel.tsx:16` |
| `none` | `client/src/components/TranscriptSyncPanel.tsx:16` |

### `client/src/components/WatchPage.VideoSize` — `client/src/components/WatchPage.tsx:56`

*literal union type alias `VideoSize` - a single declaring symbol*

| value | declared at |
|---|---|
| `N` | `client/src/components/WatchPage.tsx:56` |
| `L` | `client/src/components/WatchPage.tsx:56` |

### `client/src/components/shared/BatchToolbar.PopoverType` — `client/src/components/shared/BatchToolbar.tsx:26`

*literal union type alias `PopoverType` - a single declaring symbol*

| value | declared at |
|---|---|
| `rename` | `client/src/components/shared/BatchToolbar.tsx:26` |
| `moveChapter` | `client/src/components/shared/BatchToolbar.tsx:26` |
| `addTag` | `client/src/components/shared/BatchToolbar.tsx:26` |
| `removeTag` | `client/src/components/shared/BatchToolbar.tsx:26` |

### `client/src/components/shared/ConfirmationModal.ConfirmationModalProps.variant` — `client/src/components/shared/ConfirmationModal.tsx:26`

Confirm button color variant

*literal union type of `variant` - a single declaring symbol*

| value | declared at |
|---|---|
| `primary` | `client/src/components/shared/ConfirmationModal.tsx:26` |
| `danger` | `client/src/components/shared/ConfirmationModal.tsx:26` |
| `warning` | `client/src/components/shared/ConfirmationModal.tsx:26` |

### `client/src/components/shared/RecordingDelete.Pending.kind` — `client/src/components/shared/RecordingDelete.tsx:22-30`

*the `kind` discriminator of union type `Pending` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `segment` | `client/src/components/shared/RecordingDelete.tsx:24` |
| `trash` | `client/src/components/shared/RecordingDelete.tsx:30` |

### `client/src/components/shared/VideoControlsBar.VIDEO_SIZES` — `client/src/components/shared/VideoControlsBar.tsx:14`

*`as const` array `VIDEO_SIZES`, typed from by `typeof VIDEO_SIZES[number]` - a single declaring symbol*

| value | declared at |
|---|---|
| `N` | `client/src/components/shared/VideoControlsBar.tsx:14` |
| `L` | `client/src/components/shared/VideoControlsBar.tsx:14` |

### `client/src/components/shared/VideoPlayerModal.VideoSize` — `client/src/components/shared/VideoPlayerModal.tsx:21`

*literal union type alias `VideoSize` - a single declaring symbol*

| value | declared at |
|---|---|
| `N` | `client/src/components/shared/VideoPlayerModal.tsx:21` |
| `L` | `client/src/components/shared/VideoPlayerModal.tsx:21` |

### `client/src/components/shared/storage/StorageActions.StorageActionsProps.pendingAction` — `client/src/components/shared/storage/StorageActions.tsx:27`

*literal union type of `pendingAction` - a single declaring symbol*

| value | declared at |
|---|---|
| `hold` | `client/src/components/shared/storage/StorageActions.tsx:27` |
| `restore` | `client/src/components/shared/storage/StorageActions.tsx:27` |
| `archive` | `client/src/components/shared/storage/StorageActions.tsx:27` |
| `held-archive` | `client/src/components/shared/storage/StorageActions.tsx:27` |

### `client/src/components/shared/storage/StorageActions.PopoverName` — `client/src/components/shared/storage/StorageActions.tsx:35`

*literal union type alias `PopoverName` - a single declaring symbol*

| value | declared at |
|---|---|
| `archive` | `client/src/components/shared/storage/StorageActions.tsx:35` |
| `held-archive` | `client/src/components/shared/storage/StorageActions.tsx:35` |

### `client/src/hooks/useBrandsApi.BrandInfo.source` — `client/src/hooks/useBrandsApi.ts:11`

*literal union type of `source` - a single declaring symbol*

| value | declared at |
|---|---|
| `brands.json` | `client/src/hooks/useBrandsApi.ts:11` |
| `disk` | `client/src/hooks/useBrandsApi.ts:11` |

### `client/src/hooks/useConfigApi.WatcherInfo.status` — `client/src/hooks/useConfigApi.ts:55`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `active` | `client/src/hooks/useConfigApi.ts:55` |
| `error` | `client/src/hooks/useConfigApi.ts:55` |

### `client/src/hooks/useMicAnalyser.MicStatus` — `client/src/hooks/useMicAnalyser.ts:54`

*literal union type alias `MicStatus` - a single declaring symbol*

| value | declared at |
|---|---|
| `idle` | `client/src/hooks/useMicAnalyser.ts:54` |
| `starting` | `client/src/hooks/useMicAnalyser.ts:54` |
| `running` | `client/src/hooks/useMicAnalyser.ts:54` |
| `error` | `client/src/hooks/useMicAnalyser.ts:54` |

### `client/src/hooks/useMicAnalyser.MicMode` — `client/src/hooks/useMicAnalyser.ts:61`

DECLARED by the operator, never inferred (spec §3.0). ROOM characterises the background

*literal union type alias `MicMode` - a single declaring symbol*

| value | declared at |
|---|---|
| `room` | `client/src/hooks/useMicAnalyser.ts:61` |
| `speaking` | `client/src/hooks/useMicAnalyser.ts:61` |

### `client/src/hooks/useMicAnalyser.ProbeVerdict` — `client/src/hooks/useMicAnalyser.ts:99`

Gate 3 — the system-processing probe.

*literal union type alias `ProbeVerdict` - a single declaring symbol*

| value | declared at |
|---|---|
| `clean` | `client/src/hooks/useMicAnalyser.ts:99` |
| `suspicious` | `client/src/hooks/useMicAnalyser.ts:99` |
| `inconclusive` | `client/src/hooks/useMicAnalyser.ts:99` |

### `client/src/hooks/useProjectsApi.NextCodeResponse.state` — `client/src/hooks/useProjectsApi.ts:288`

*literal union type of `state` - a single declaring symbol*

| value | declared at |
|---|---|
| `ok` | `client/src/hooks/useProjectsApi.ts:288` |
| `empty` | `client/src/hooks/useProjectsApi.ts:288` |
| `unreadable` | `client/src/hooks/useProjectsApi.ts:288` |
| `exhausted` | `client/src/hooks/useProjectsApi.ts:288` |

### `client/src/hooks/useRecordingsApi.TrashArtifact.kind` — `client/src/hooks/useRecordingsApi.ts:69`

*literal union type of `kind` - a single declaring symbol*

| value | declared at |
|---|---|
| `recording` | `client/src/hooks/useRecordingsApi.ts:69` |
| `transcript` | `client/src/hooks/useRecordingsApi.ts:69` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest.mode` — `client/src/hooks/useSegmentsApi.ts:6-25`

*the `mode` discriminator of union type `SegmentOpRequest` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `replace` | `client/src/hooks/useSegmentsApi.ts:8` |
| `insert` | `client/src/hooks/useSegmentsApi.ts:16` |
| `reorder` | `client/src/hooks/useSegmentsApi.ts:23` |
| `delete` | `client/src/hooks/useSegmentsApi.ts:24` |
| `send` | `client/src/hooks/useSegmentsApi.ts:25` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest[mode=reorder].direction` — `client/src/hooks/useSegmentsApi.ts:23`

*literal union type of `direction` - a single declaring symbol*

| value | declared at |
|---|---|
| `up` | `client/src/hooks/useSegmentsApi.ts:23` |
| `down` | `client/src/hooks/useSegmentsApi.ts:23` |

### `client/src/hooks/useShiftHover.PreviewContent.type` — `client/src/hooks/useShiftHover.ts:17`

*the `type` discriminator of union type `PreviewContent` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `image` | `client/src/hooks/useShiftHover.ts:4` |
| `text` | `client/src/hooks/useShiftHover.ts:12` |

### `client/src/utils/formatting.TimeFormatStyle` — `client/src/utils/formatting.ts:52`

FR-41: Time format styles

*literal union type alias `TimeFormatStyle` - a single declaring symbol*

| value | declared at |
|---|---|
| `smart` | `client/src/utils/formatting.ts:52` |
| `youtube` | `client/src/utils/formatting.ts:52` |
| `seconds` | `client/src/utils/formatting.ts:52` |

### `client/src/utils/micGrading.Grade` — `client/src/utils/micGrading.ts:22`

*literal union type alias `Grade` - a single declaring symbol*

| value | declared at |
|---|---|
| `green` | `client/src/utils/micGrading.ts:22` |
| `orange` | `client/src/utils/micGrading.ts:22` |
| `red` | `client/src/utils/micGrading.ts:22` |
| `grey` | `client/src/utils/micGrading.ts:22` |

### `client/src/utils/micTrajectory.Direction` — `client/src/utils/micTrajectory.ts:33`

*literal union type alias `Direction` - a single declaring symbol*

| value | declared at |
|---|---|
| `improving` | `client/src/utils/micTrajectory.ts:33` |
| `worsening` | `client/src/utils/micTrajectory.ts:33` |
| `flat` | `client/src/utils/micTrajectory.ts:33` |
| `unknown` | `client/src/utils/micTrajectory.ts:33` |

### `client/src/utils/micZones.ZoneKind` — `client/src/utils/micZones.ts:12`

*literal union type alias `ZoneKind` - a single declaring symbol*

| value | declared at |
|---|---|
| `target` | `client/src/utils/micZones.ts:12` |
| `caution` | `client/src/utils/micZones.ts:12` |
| `danger` | `client/src/utils/micZones.ts:12` |

### `client/src/utils/segmentLanding.LandsAs.mode` — `client/src/utils/segmentLanding.ts:6-9`

*the `mode` discriminator of union type `LandsAs` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `next` | `client/src/utils/segmentLanding.ts:7` |
| `replace` | `client/src/utils/segmentLanding.ts:8` |
| `insert` | `client/src/utils/segmentLanding.ts:9` |

### `server/src/config/configManager.ConfigSaveResult.saved` — `server/src/config/configManager.ts:72`

*the `saved` discriminator of union type `ConfigSaveResult` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `true` | `server/src/config/configManager.ts:72` |
| `false` | `server/src/config/configManager.ts:72` |

### `server/src/config/env.envSchema.NODE_ENV` — `server/src/config/env.ts:6`

*`z.enum` `NODE_ENV` - a single declaring symbol*

| value | declared at |
|---|---|
| `development` | `server/src/config/env.ts:6` |
| `production` | `server/src/config/env.ts:6` |
| `test` | `server/src/config/env.ts:6` |

### `server/src/events/routeTable.Method` — `server/src/events/routeTable.ts:12`

The ONE route table: every web route FliHub answers, named as a verb (plan §4 FliHub; names from

*literal union type alias `Method` - a single declaring symbol*

| value | declared at |
|---|---|
| `GET` | `server/src/events/routeTable.ts:12` |
| `POST` | `server/src/events/routeTable.ts:12` |
| `PUT` | `server/src/events/routeTable.ts:12` |
| `PATCH` | `server/src/events/routeTable.ts:12` |
| `DELETE` | `server/src/events/routeTable.ts:12` |

### `server/src/events/routeTable.Effect` — `server/src/events/routeTable.ts:13`

*literal union type alias `Effect` - a single declaring symbol*

| value | declared at |
|---|---|
| `read-only` | `server/src/events/routeTable.ts:13` |
| `reversible-write` | `server/src/events/routeTable.ts:13` |
| `destructive` | `server/src/events/routeTable.ts:13` |
| `external-side-effect` | `server/src/events/routeTable.ts:13` |

### `server/src/events/routeTable.ID_PATTERNS` — `server/src/events/routeTable.ts:16-24`

*`as const` object keys `ID_PATTERNS`, typed from by `keyof typeof ID_PATTERNS` - a single declaring symbol*

| value | declared at |
|---|---|
| `brand` | `server/src/events/routeTable.ts:17` |
| `project` | `server/src/events/routeTable.ts:18` |
| `code` | `server/src/events/routeTable.ts:19` |
| `video` | `server/src/events/routeTable.ts:21` |
| `id` | `server/src/events/routeTable.ts:23` |

### `server/src/routes/transcriptions.Pass2Watch.status` — `server/src/routes/transcriptions.ts:46`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `queued` | `server/src/routes/transcriptions.ts:46` |
| `running` | `server/src/routes/transcriptions.ts:46` |

### `server/src/scripts/scanProjects.DiscrepancyType` — `server/src/scripts/scanProjects.ts:30`

*literal union type alias `DiscrepancyType` - a single declaring symbol*

| value | declared at |
|---|---|
| `naming` | `server/src/scripts/scanProjects.ts:30` |
| `structural` | `server/src/scripts/scanProjects.ts:30` |
| `derivative` | `server/src/scripts/scanProjects.ts:30` |
| `state` | `server/src/scripts/scanProjects.ts:30` |

### `server/src/scripts/scanProjects.DiscrepancySeverity` — `server/src/scripts/scanProjects.ts:31`

*literal union type alias `DiscrepancySeverity` - a single declaring symbol*

| value | declared at |
|---|---|
| `error` | `server/src/scripts/scanProjects.ts:31` |
| `warning` | `server/src/scripts/scanProjects.ts:31` |
| `info` | `server/src/scripts/scanProjects.ts:31` |

### `server/src/utils/brands.BrandInfo.source` — `server/src/utils/brands.ts:19`

*literal union type of `source` - a single declaring symbol*

| value | declared at |
|---|---|
| `brands.json` | `server/src/utils/brands.ts:19` |
| `disk` | `server/src/utils/brands.ts:19` |

### `server/src/utils/brollRegister.BrollRefusal` — `server/src/utils/brollRegister.ts:14-21`

*literal union type alias `BrollRefusal` - a single declaring symbol*

| value | declared at |
|---|---|
| `file-not-found` | `server/src/utils/brollRegister.ts:15` |
| `unusable-file` | `server/src/utils/brollRegister.ts:16` |
| `project-not-found` | `server/src/utils/brollRegister.ts:17` |
| `project-ambiguous` | `server/src/utils/brollRegister.ts:18` |
| `invalid-input` | `server/src/utils/brollRegister.ts:19` |
| `unavailable` | `server/src/utils/brollRegister.ts:20` |
| `failed` | `server/src/utils/brollRegister.ts:21` |

### `server/src/utils/brollRegister.BrollRegisterResult.ok` — `server/src/utils/brollRegister.ts:48`

*the `ok` discriminator of union type `BrollRegisterResult` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `true` | `server/src/utils/brollRegister.ts:34` |
| `false` | `server/src/utils/brollRegister.ts:44` |

### `server/src/utils/chapterExtraction.MatchResult.matchType` — `server/src/utils/chapterExtraction.ts:266`

*literal union type of `matchType` - a single declaring symbol*

| value | declared at |
|---|---|
| `exact_phrase` | `server/src/utils/chapterExtraction.ts:266` |
| `partial_words` | `server/src/utils/chapterExtraction.ts:266` |
| `similarity` | `server/src/utils/chapterExtraction.ts:266` |

### `server/src/utils/finalMedia.FinalMediaLocation` — `server/src/utils/finalMedia.ts:16`

*literal union type alias `FinalMediaLocation` - a single declaring symbol*

| value | declared at |
|---|---|
| `final` | `server/src/utils/finalMedia.ts:16` |
| `s3-staging` | `server/src/utils/finalMedia.ts:16` |
| `root` | `server/src/utils/finalMedia.ts:16` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.status` — `server/src/utils/flitoolsClient.ts:33`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `queued` | `server/src/utils/flitoolsClient.ts:33` |
| `running` | `server/src/utils/flitoolsClient.ts:33` |
| `done` | `server/src/utils/flitoolsClient.ts:33` |
| `failed` | `server/src/utils/flitoolsClient.ts:33` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.upgrade.status` — `server/src/utils/flitoolsClient.ts:39`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `queued` | `server/src/utils/flitoolsClient.ts:39` |
| `running` | `server/src/utils/flitoolsClient.ts:39` |
| `done` | `server/src/utils/flitoolsClient.ts:39` |
| `failed` | `server/src/utils/flitoolsClient.ts:39` |
| `none` | `server/src/utils/flitoolsClient.ts:39` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.result.reused` — `server/src/utils/flitoolsClient.ts:50`

*literal union type of `reused` - a single declaring symbol*

| value | declared at |
|---|---|
| `cache` | `server/src/utils/flitoolsClient.ts:50` |
| `beside` | `server/src/utils/flitoolsClient.ts:50` |

### `server/src/utils/flitoolsClient.FlitoolsFailure` — `server/src/utils/flitoolsClient.ts:57`

*literal union type alias `FlitoolsFailure` - a single declaring symbol*

| value | declared at |
|---|---|
| `unavailable` | `server/src/utils/flitoolsClient.ts:57` |
| `refused` | `server/src/utils/flitoolsClient.ts:57` |
| `job-not-found` | `server/src/utils/flitoolsClient.ts:57` |
| `failed` | `server/src/utils/flitoolsClient.ts:57` |
| `not-saved` | `server/src/utils/flitoolsClient.ts:57` |

### `server/src/utils/nextProjectCode.NextCodeResult.state` — `server/src/utils/nextProjectCode.ts:72`

*literal union type of `state` - a single declaring symbol*

| value | declared at |
|---|---|
| `ok` | `server/src/utils/nextProjectCode.ts:72` |
| `empty` | `server/src/utils/nextProjectCode.ts:72` |
| `unreadable` | `server/src/utils/nextProjectCode.ts:72` |
| `exhausted` | `server/src/utils/nextProjectCode.ts:72` |

### `server/src/utils/openContext.ApplyResult.kind` — `server/src/utils/openContext.ts:57-60`

*the `kind` discriminator of union type `ApplyResult` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `applied` | `server/src/utils/openContext.ts:58` |
| `missing` | `server/src/utils/openContext.ts:59` |
| `refused` | `server/src/utils/openContext.ts:60` |

### `server/src/utils/openContext.ApplyResult[kind=refused].status` — `server/src/utils/openContext.ts:60`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `400` | `server/src/utils/openContext.ts:60` |
| `404` | `server/src/utils/openContext.ts:60` |
| `409` | `server/src/utils/openContext.ts:60` |
| `503` | `server/src/utils/openContext.ts:60` |

### `server/src/utils/openContext.Resolution.kind` — `server/src/utils/openContext.ts:64-66`

*the `kind` discriminator of union type `Resolution` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `resolved` | `server/src/utils/openContext.ts:65` |
| `refused` | `server/src/utils/openContext.ts:66` |

### `server/src/utils/openContext.Resolution[kind=refused].status` — `server/src/utils/openContext.ts:66`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `400` | `server/src/utils/openContext.ts:66` |
| `404` | `server/src/utils/openContext.ts:66` |
| `409` | `server/src/utils/openContext.ts:66` |
| `503` | `server/src/utils/openContext.ts:66` |

### `server/src/utils/projectState.ProjectLevelField` — `server/src/utils/projectState.ts:103`

Recording sets: in a set project these fields are the PROJECT's, one shared copy in the

*literal union type alias `ProjectLevelField` - a single declaring symbol*

| value | declared at |
|---|---|
| `title` | `server/src/utils/projectState.ts:103` |
| `ships` | `server/src/utils/projectState.ts:103` |
| `glingDictionary` | `server/src/utils/projectState.ts:103` |

### `server/src/utils/recordingArtifacts.ArtifactKind` — `server/src/utils/recordingArtifacts.ts:15`

*literal union type alias `ArtifactKind` - a single declaring symbol*

| value | declared at |
|---|---|
| `recording` | `server/src/utils/recordingArtifacts.ts:15` |
| `transcript` | `server/src/utils/recordingArtifacts.ts:15` |

### `server/src/utils/reporters.Recording.folder` — `server/src/utils/reporters.ts:77`

*literal union type of `folder` - a single declaring symbol*

| value | declared at |
|---|---|
| `recordings` | `server/src/utils/reporters.ts:77` |
| `safe` | `server/src/utils/reporters.ts:77` |

### `server/src/utils/segmentOps.SegmentOpInput.mode` — `server/src/utils/segmentOps.ts:39-59`

*the `mode` discriminator of union type `SegmentOpInput` - each value declared by a literal type in one variant*

| value | declared at |
|---|---|
| `replace` | `server/src/utils/segmentOps.ts:41` |
| `insert` | `server/src/utils/segmentOps.ts:49` |
| `reorder` | `server/src/utils/segmentOps.ts:56` |
| `delete` | `server/src/utils/segmentOps.ts:57` |
| `send` | `server/src/utils/segmentOps.ts:59` |

### `server/src/utils/segmentOps.SegmentOpInput[mode=reorder].direction` — `server/src/utils/segmentOps.ts:56`

*literal union type of `direction` - a single declaring symbol*

| value | declared at |
|---|---|
| `up` | `server/src/utils/segmentOps.ts:56` |
| `down` | `server/src/utils/segmentOps.ts:56` |

### `server/src/utils/segmentOps.BlockerKind` — `server/src/utils/segmentOps.ts:61-69`

*literal union type alias `BlockerKind` - a single declaring symbol*

| value | declared at |
|---|---|
| `invalid` | `server/src/utils/segmentOps.ts:62` |
| `not-found` | `server/src/utils/segmentOps.ts:63` |
| `ambiguous` | `server/src/utils/segmentOps.ts:64` |
| `transcribing` | `server/src/utils/segmentOps.ts:65` |
| `referenced` | `server/src/utils/segmentOps.ts:66` |
| `collision` | `server/src/utils/segmentOps.ts:67` |
| `unreadable` | `server/src/utils/segmentOps.ts:68` |
| `nothing-to-undo` | `server/src/utils/segmentOps.ts:69` |

### `server/src/utils/storageTree.HEAVY_SUBFOLDERS` — `server/src/utils/storageTree.ts:23`

*`as const` array `HEAVY_SUBFOLDERS`, typed from by `typeof HEAVY_SUBFOLDERS[number]` - a single declaring symbol*

| value | declared at |
|---|---|
| `recordings` | `server/src/utils/storageTree.ts:23` |
| `hub/recordings` | `server/src/utils/storageTree.ts:23` |
| `recording-shadows` | `server/src/utils/storageTree.ts:23` |
| `final` | `server/src/utils/storageTree.ts:23` |
| `b-roll` | `server/src/utils/storageTree.ts:23` |

### `shared/apiRegistry.HttpMethod` — `shared/apiRegistry.ts:6`

API Registry

*literal union type alias `HttpMethod` - a single declaring symbol*

| value | declared at |
|---|---|
| `GET` | `shared/apiRegistry.ts:6` |
| `POST` | `shared/apiRegistry.ts:6` |
| `PUT` | `shared/apiRegistry.ts:6` |
| `PATCH` | `shared/apiRegistry.ts:6` |
| `DELETE` | `shared/apiRegistry.ts:6` |

### `shared/apiRegistry.ParameterType` — `shared/apiRegistry.ts:7`

*literal union type alias `ParameterType` - a single declaring symbol*

| value | declared at |
|---|---|
| `path` | `shared/apiRegistry.ts:7` |
| `query` | `shared/apiRegistry.ts:7` |
| `body` | `shared/apiRegistry.ts:7` |

### `shared/apiRegistry.DataType` — `shared/apiRegistry.ts:8`

*literal union type alias `DataType` - a single declaring symbol*

| value | declared at |
|---|---|
| `string` | `shared/apiRegistry.ts:8` |
| `number` | `shared/apiRegistry.ts:8` |
| `boolean` | `shared/apiRegistry.ts:8` |
| `object` | `shared/apiRegistry.ts:8` |
| `array` | `shared/apiRegistry.ts:8` |

### `shared/contextSchemas.OpenContextArgSchema` — `shared/contextSchemas.ts:11`

*`z.enum` `OpenContextArgSchema` - a single declaring symbol*

*aliases* `OpenContextArg` `shared/contextSchemas.ts:12`

| value | declared at |
|---|---|
| `brand` | `shared/contextSchemas.ts:11` |
| `project` | `shared/contextSchemas.ts:11` |
| `video` | `shared/contextSchemas.ts:11` |

### `shared/contextSchemas.HubContextSchema.membership` — `shared/contextSchemas.ts:24`

*`z.enum` `membership` - a single declaring symbol*

| value | declared at |
|---|---|
| `member` | `shared/contextSchemas.ts:24` |
| `folder` | `shared/contextSchemas.ts:24` |

### `shared/contextSchemas.ContextRefusalSchema.code` — `shared/contextSchemas.ts:49`

*`z.enum` `code` - members read through `REFUSAL_CODES` (shared/contextSchemas.REFUSAL_CODES) - a single declaring symbol*

| value | declared at |
|---|---|
| `missing` | `shared/contextSchemas.ts:37` |
| `unknown-brand` | `shared/contextSchemas.ts:38` |
| `no-brand-root` | `shared/contextSchemas.ts:39` |
| `registry-unreadable` | `shared/contextSchemas.ts:40` |
| `project-not-found` | `shared/contextSchemas.ts:41` |
| `project-ambiguous` | `shared/contextSchemas.ts:42` |
| `not-a-project` | `shared/contextSchemas.ts:43` |
| `video-invalid` | `shared/contextSchemas.ts:44` |
| `video-not-found` | `shared/contextSchemas.ts:45` |

### `shared/types.MachineRole` — `shared/types.ts:4`

*literal union type alias `MachineRole` - a single declaring symbol*

| value | declared at |
|---|---|
| `recorder` | `shared/types.ts:4` |
| `editor` | `shared/types.ts:4` |

### `shared/types.SoundHole.cuts` — `shared/types.ts:25`

Which side of the hole is speech: it chops a word's end, a word's start, or both.

*literal union type of `cuts` - a single declaring symbol*

| value | declared at |
|---|---|
| `word-end` | `shared/types.ts:25` |
| `word-start` | `shared/types.ts:25` |
| `both` | `shared/types.ts:25` |

### `shared/types.SoundHoleCheck.status` — `shared/types.ts:29`

ok (checked, none) · holes (shout) · unknown (could not read the audio — NOT clean)

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `ok` | `shared/types.ts:29` |
| `holes` | `shared/types.ts:29` |
| `unknown` | `shared/types.ts:29` |

### `shared/types.ProjectAspectValue` — `shared/types.ts:38`

*literal union type alias `ProjectAspectValue` - a single declaring symbol*

| value | declared at |
|---|---|
| `16:9` | `shared/types.ts:38` |
| `9:16` | `shared/types.ts:38` |
| `1:1` | `shared/types.ts:38` |

### `shared/types.AspectCheck.status` — `shared/types.ts:41`

ok · mismatch (shout) · skipped (project has no aspect set) · unknown (could not probe)

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `ok` | `shared/types.ts:41` |
| `mismatch` | `shared/types.ts:41` |
| `skipped` | `shared/types.ts:41` |
| `unknown` | `shared/types.ts:41` |

### `shared/types.DiskThresholdLevel` — `shared/types.ts:145`

*literal union type alias `DiskThresholdLevel` - a single declaring symbol*

| value | declared at |
|---|---|
| `faint` | `shared/types.ts:145` |
| `amber` | `shared/types.ts:145` |
| `red` | `shared/types.ts:145` |

### `shared/types.HoldLocation` — `shared/types.ts:148`

*literal union type alias `HoldLocation` - a single declaring symbol*

| value | declared at |
|---|---|
| `local-only` | `shared/types.ts:148` |
| `holding-only` | `shared/types.ts:148` |
| `both` | `shared/types.ts:148` |
| `unknown` | `shared/types.ts:148` |

### `shared/types.ArchiveState` — `shared/types.ts:173`

*literal union type alias `ArchiveState` - a single declaring symbol*

| value | declared at |
|---|---|
| `local` | `shared/types.ts:173` |
| `held-local` | `shared/types.ts:173` |
| `held-only` | `shared/types.ts:173` |

### `shared/types.StorageState` — `shared/types.ts:199`

*literal union type alias `StorageState` - a single declaring symbol*

| value | declared at |
|---|---|
| `active` | `shared/types.ts:199` |
| `held` | `shared/types.ts:199` |
| `archived` | `shared/types.ts:199` |

### `shared/types.StorageClassification` — `shared/types.ts:200`

*literal union type alias `StorageClassification` - a single declaring symbol*

| value | declared at |
|---|---|
| `heavy` | `shared/types.ts:200` |
| `light` | `shared/types.ts:200` |

### `shared/types.StorageLocation` — `shared/types.ts:201`

*literal union type alias `StorageLocation` - a single declaring symbol*

| value | declared at |
|---|---|
| `local` | `shared/types.ts:201` |
| `holding` | `shared/types.ts:201` |
| `published` | `shared/types.ts:201` |

### `shared/types.StorageActivityAction` — `shared/types.ts:251`

*literal union type alias `StorageActivityAction` - a single declaring symbol*

| value | declared at |
|---|---|
| `hold` | `shared/types.ts:251` |
| `restore-held` | `shared/types.ts:251` |
| `archive` | `shared/types.ts:251` |
| `unarchive` | `shared/types.ts:251` |
| `held-archive` | `shared/types.ts:251` |

### `shared/types.RenameRequest.destination` — `shared/types.ts:276`

*literal union type of `destination` - a single declaring symbol*

| value | declared at |
|---|---|
| `recordings` | `shared/types.ts:276` |
| `b-roll` | `shared/types.ts:276` |

### `shared/types.ProjectPriority` — `shared/types.ts:313`

*literal union type alias `ProjectPriority` - a single declaring symbol*

| value | declared at |
|---|---|
| `pinned` | `shared/types.ts:313` |
| `normal` | `shared/types.ts:313` |

### `shared/types.ProjectStage` — `shared/types.ts:316-326`

*literal union type alias `ProjectStage` - a single declaring symbol*

| value | declared at |
|---|---|
| `planning` | `shared/types.ts:317` |
| `recording` | `shared/types.ts:318` |
| `first-edit` | `shared/types.ts:319` |
| `second-edit` | `shared/types.ts:320` |
| `review` | `shared/types.ts:321` |
| `ready-to-publish` | `shared/types.ts:322` |
| `published` | `shared/types.ts:323` |
| `archived` | `shared/types.ts:324` |
| `shelved` | `shared/types.ts:325` |
| `remix` | `shared/types.ts:326` |

### `shared/types.TranscriptionStatus` — `shared/types.ts:595`

*literal union type alias `TranscriptionStatus` - a single declaring symbol*

| value | declared at |
|---|---|
| `none` | `shared/types.ts:595` |
| `queued` | `shared/types.ts:595` |
| `transcribing` | `shared/types.ts:595` |
| `complete` | `shared/types.ts:595` |
| `error` | `shared/types.ts:595` |

### `shared/types.FlitoolsJobRef.status` — `shared/types.ts:621`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `queued` | `shared/types.ts:621` |
| `running` | `shared/types.ts:621` |
| `done` | `shared/types.ts:621` |
| `failed` | `shared/types.ts:621` |

### `shared/types.Pass2JobView.status` — `shared/types.ts:629`

'unknown' = FliHub has not asked FliTools yet (a watch saved by an older FliHub).

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `queued` | `shared/types.ts:629` |
| `running` | `shared/types.ts:629` |
| `unknown` | `shared/types.ts:629` |

### `shared/types.TranscriptionCancelResponse.where` — `shared/types.ts:639`

flihub-queue = removed before FliTools got it; flitools = FliTools cancelled its queued job.

*literal union type of `where` - a single declaring symbol*

| value | declared at |
|---|---|
| `flihub-queue` | `shared/types.ts:639` |
| `flitools` | `shared/types.ts:639` |

### `shared/types.TranscriptionStatusResponse.pass` — `shared/types.ts:675`

*literal union type of `pass` - a single declaring symbol*

| value | declared at |
|---|---|
| `1` | `shared/types.ts:675` |
| `2` | `shared/types.ts:675` |

### `shared/types.FinalMediaLocation` — `shared/types.ts:697`

*literal union type alias `FinalMediaLocation` - a single declaring symbol*

| value | declared at |
|---|---|
| `final` | `shared/types.ts:697` |
| `s3-staging` | `shared/types.ts:697` |
| `root` | `shared/types.ts:697` |

### `shared/types.ChapterMatchStatus` — `shared/types.ts:728`

*literal union type alias `ChapterMatchStatus` - a single declaring symbol*

| value | declared at |
|---|---|
| `matched` | `shared/types.ts:728` |
| `low_confidence` | `shared/types.ts:728` |
| `not_found` | `shared/types.ts:728` |

### `shared/types.ChapterMatchCandidate.matchMethod` — `shared/types.ts:736`

*literal union type of `matchMethod` - a single declaring symbol*

| value | declared at |
|---|---|
| `phrase` | `shared/types.ts:736` |
| `partial` | `shared/types.ts:736` |
| `keyword` | `shared/types.ts:736` |

### `shared/types.ChapterVerifyResponse.recommendation.action` — `shared/types.ts:790`

*literal union type of `action` - a single declaring symbol*

| value | declared at |
|---|---|
| `use_current` | `shared/types.ts:790` |
| `use_alternative` | `shared/types.ts:790` |
| `manual_timestamp` | `shared/types.ts:790` |
| `skip` | `shared/types.ts:790` |

### `shared/types.ChapterOverride.action` — `shared/types.ts:803`

*literal union type of `action` - a single declaring symbol*

| value | declared at |
|---|---|
| `override` | `shared/types.ts:803` |
| `skip` | `shared/types.ts:803` |

### `shared/types.SetChapterOverrideRequest.action` — `shared/types.ts:814`

*literal union type of `action` - a single declaring symbol*

| value | declared at |
|---|---|
| `override` | `shared/types.ts:814` |
| `skip` | `shared/types.ts:814` |

### `shared/types.ChapterRecordingConfig.resolution` — `shared/types.ts:829`

*literal union type of `resolution` - a single declaring symbol*

| value | declared at |
|---|---|
| `720p` | `shared/types.ts:829` |
| `1080p` | `shared/types.ts:829` |

### `shared/types.ChapterGenerationProgress.status` — `shared/types.ts:852`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `pending` | `shared/types.ts:852` |
| `generating` | `shared/types.ts:852` |
| `complete` | `shared/types.ts:852` |
| `error` | `shared/types.ts:852` |

### `shared/types.QueueAllResponse.scope` — `shared/types.ts:1015`

*literal union type of `scope` - a single declaring symbol*

| value | declared at |
|---|---|
| `project` | `shared/types.ts:1015` |
| `chapter` | `shared/types.ts:1015` |

### `shared/types.EnvironmentResponse.platform` — `shared/types.ts:1071`

*literal union type of `platform` - a single declaring symbol*

| value | declared at |
|---|---|
| `win32` | `shared/types.ts:1071` |
| `linux` | `shared/types.ts:1071` |
| `darwin` | `shared/types.ts:1071` |

### `shared/types.EnvironmentResponse.pathFormat` — `shared/types.ts:1073`

*literal union type of `pathFormat` - a single declaring symbol*

| value | declared at |
|---|---|
| `windows` | `shared/types.ts:1073` |
| `linux` | `shared/types.ts:1073` |

### `shared/types.ProjectShips` — `shared/types.ts:1121`

FR-168: RENDER GRAIN — does this project ship ONE video, or one video per chapter?

*literal union type alias `ProjectShips` - a single declaring symbol*

| value | declared at |
|---|---|
| `per-project` | `shared/types.ts:1121` |
| `per-chapter` | `shared/types.ts:1121` |

### `shared/types.FolderKey` — `shared/types.ts:1172-1190`

*literal union type alias `FolderKey` - a single declaring symbol*

| value | declared at |
|---|---|
| `ecamm` | `shared/types.ts:1173` |
| `downloads` | `shared/types.ts:1174` |
| `recordings` | `shared/types.ts:1175` |
| `safe` | `shared/types.ts:1176` |
| `trash` | `shared/types.ts:1177` |
| `images` | `shared/types.ts:1178` |
| `thumbs` | `shared/types.ts:1179` |
| `transcripts` | `shared/types.ts:1180` |
| `project` | `shared/types.ts:1181` |
| `final` | `shared/types.ts:1182` |
| `s3Staging` | `shared/types.ts:1183` |
| `s3Prep` | `shared/types.ts:1184` |
| `s3Post` | `shared/types.ts:1185` |
| `inbox` | `shared/types.ts:1186` |
| `chapters` | `shared/types.ts:1187` |
| `edit-1st` | `shared/types.ts:1188` |
| `edit-2nd` | `shared/types.ts:1189` |
| `edit-final` | `shared/types.ts:1190` |

### `shared/types.EditFolderKey` — `shared/types.ts:1193`

*literal union type alias `EditFolderKey` - a single declaring symbol*

| value | declared at |
|---|---|
| `edit-1st` | `shared/types.ts:1193` |
| `edit-2nd` | `shared/types.ts:1193` |
| `edit-final` | `shared/types.ts:1193` |

### `shared/types.ManifestFileStatus.status` — `shared/types.ts:1198`

*literal union type of `status` - a single declaring symbol*

| value | declared at |
|---|---|
| `present` | `shared/types.ts:1198` |
| `missing` | `shared/types.ts:1198` |
| `changed` | `shared/types.ts:1198` |

### `shared/types.ManifestStatus` — `shared/types.ts:1204`

*literal union type alias `ManifestStatus` - a single declaring symbol*

| value | declared at |
|---|---|
| `present` | `shared/types.ts:1204` |
| `cleaned` | `shared/types.ts:1204` |
| `changed` | `shared/types.ts:1204` |
| `missing` | `shared/types.ts:1204` |
| `no-manifest` | `shared/types.ts:1204` |

### `shared/types.MicCheckMode` — `shared/types.ts:1280`

One rolling sample, posted ~1 Hz. The worklet emits ~23 Hz; posting at that rate

*literal union type alias `MicCheckMode` - a single declaring symbol*

| value | declared at |
|---|---|
| `room` | `shared/types.ts:1280` |
| `speaking` | `shared/types.ts:1280` |

### `shared/types.MicCheckEventKind` — `shared/types.ts:1310-1315`

*literal union type alias `MicCheckEventKind` - a single declaring symbol*

| value | declared at |
|---|---|
| `level-step` | `shared/types.ts:1311` |
| `clip` | `shared/types.ts:1312` |
| `near-clip-run` | `shared/types.ts:1313` |
| `level-instability` | `shared/types.ts:1314` |
| `room-contaminated` | `shared/types.ts:1315` |

### `shared/types.MicCheckProbeVerdict` — `shared/types.ts:1341`

*literal union type alias `MicCheckProbeVerdict` - a single declaring symbol*

| value | declared at |
|---|---|
| `clean` | `shared/types.ts:1341` |
| `suspicious` | `shared/types.ts:1341` |
| `inconclusive` | `shared/types.ts:1341` |

### `shared/types.RecordingSetRole` — `shared/types.ts:1436`

*literal union type alias `RecordingSetRole` - a single declaring symbol*

| value | declared at |
|---|---|
| `video` | `shared/types.ts:1436` |
| `part` | `shared/types.ts:1436` |

### `shared/types.RecordingSetChangeResponse.reason` — `shared/types.ts:1472`

*literal union type of `reason` - a single declaring symbol*

| value | declared at |
|---|---|
| `no-project` | `shared/types.ts:1472` |
| `not-a-set-project` | `shared/types.ts:1472` |
| `bad-id` | `shared/types.ts:1472` |
| `set-exists` | `shared/types.ts:1472` |
| `no-such-set` | `shared/types.ts:1472` |

## Closed sets — derived (no declaring symbol)

Each set below was read out of the real authority — control flow, membership tests, dispatch tables — because nothing declares it. **Correct as of this commit and fragile after it.** Each carries the refactor that would make it declared.

### `client/src/components/ApiExplorer.selectedEndpoint.method (membership)` — `client/src/components/ApiExplorer.tsx:156`

*inline membership test `[...].includes(selectedEndpoint.method)` - no declaring symbol*

| value | read from |
|---|---|
| `POST` | `client/src/components/ApiExplorer.tsx:156` |
| `PUT` | `client/src/components/ApiExplorer.tsx:156` |
| `PATCH` | `client/src/components/ApiExplorer.tsx:156` |

> **REFACTOR: the set for `selectedEndpoint.method` is inlined at client/src/components/ApiExplorer.tsx:156. Name it once (z.enum / literal union) so it has one authority.**

### `client/src/components/AssetsPage.stored (membership)` — `client/src/components/AssetsPage.tsx:209`

*inline membership test `[...].includes(stored)` - no declaring symbol*

| value | read from |
|---|---|
| `S` | `client/src/components/AssetsPage.tsx:209` |
| `M` | `client/src/components/AssetsPage.tsx:209` |
| `L` | `client/src/components/AssetsPage.tsx:209` |
| `XL` | `client/src/components/AssetsPage.tsx:209` |

> **REFACTOR: the set for `stored` is inlined at client/src/components/AssetsPage.tsx:209. Name it once (z.enum / literal union) so it has one authority.**

### `client/src/components/AssetsPage.stored (membership) #2` — `client/src/components/AssetsPage.tsx:217`

*inline membership test `[...].includes(stored)` - no declaring symbol*

| value | read from |
|---|---|
| `S` | `client/src/components/AssetsPage.tsx:217` |
| `M` | `client/src/components/AssetsPage.tsx:217` |
| `L` | `client/src/components/AssetsPage.tsx:217` |
| `XL` | `client/src/components/AssetsPage.tsx:217` |

> **REFACTOR: the set for `stored` is inlined at client/src/components/AssetsPage.tsx:217. Name it once (z.enum / literal union) so it has one authority.**

### `client/src/components/ConfigPanel.preset (branching)` — `client/src/components/ConfigPanel.tsx:844`

*if/else-if chain on `preset` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `all` | `client/src/components/ConfigPanel.tsx:844` |
| `early` | `client/src/components/ConfigPanel.tsx:846` |
| `late` | `client/src/components/ConfigPanel.tsx:847` |
| `custom` | `client/src/components/ConfigPanel.tsx:848` |

> **REFACTOR: `preset` is a closed set enforced only by control flow at client/src/components/ConfigPanel.tsx:844. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `client/src/components/InboxPage.VIEWABLE_EXTENSIONS` — `client/src/components/InboxPage.tsx:19-30`

*module constant `VIEWABLE_EXTENSIONS` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `.md` | `client/src/components/InboxPage.tsx:20` |
| `.json` | `client/src/components/InboxPage.tsx:21` |
| `.html` | `client/src/components/InboxPage.tsx:22` |
| `.txt` | `client/src/components/InboxPage.tsx:23` |
| `.css` | `client/src/components/InboxPage.tsx:24` |
| `.js` | `client/src/components/InboxPage.tsx:25` |
| `.ts` | `client/src/components/InboxPage.tsx:26` |
| `.yaml` | `client/src/components/InboxPage.tsx:27` |
| `.yml` | `client/src/components/InboxPage.tsx:28` |
| `.xml` | `client/src/components/InboxPage.tsx:29` |

> **REFACTOR (minor): `VIEWABLE_EXTENSIONS` at client/src/components/InboxPage.tsx:19 names the set but does not type it. A z.enum or `as const` + `typeof VIEWABLE_EXTENSIONS[number]` would make a wrong value a static error rather than a runtime miss.**

### `client/src/components/TranscriptionsPage.status (switch)` — `client/src/components/TranscriptionsPage.tsx:333`

*`switch` on `status` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `complete` | `client/src/components/TranscriptionsPage.tsx:334` |
| `error` | `client/src/components/TranscriptionsPage.tsx:336` |

> **REFACTOR: `status` is a closed set enforced only by control flow at client/src/components/TranscriptionsPage.tsx:333. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `client/src/utils/projectFilters.activePreset (branching)` — `client/src/utils/projectFilters.ts:39`

*if/else-if chain on `activePreset` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `needs-attention` | `client/src/utils/projectFilters.ts:39` |
| `dead` | `client/src/utils/projectFilters.ts:41` |
| `ready-to-edit` | `client/src/utils/projectFilters.ts:46` |
| `ready-to-launch-optimise` | `client/src/utils/projectFilters.ts:50` |

> **REFACTOR: `activePreset` is a closed set enforced only by control flow at client/src/utils/projectFilters.ts:39. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `server/src/routes/assets.IMAGE_EXTENSIONS` — `server/src/routes/assets.ts:30`

*module constant `IMAGE_EXTENSIONS` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `.png` | `server/src/routes/assets.ts:30` |
| `.jpg` | `server/src/routes/assets.ts:30` |
| `.jpeg` | `server/src/routes/assets.ts:30` |
| `.webp` | `server/src/routes/assets.ts:30` |

> **REFACTOR (minor): `IMAGE_EXTENSIONS` at server/src/routes/assets.ts:30 names the set but does not type it. A z.enum or `as const` + `typeof IMAGE_EXTENSIONS[number]` would make a wrong value a static error rather than a runtime miss.**

### `server/src/routes/projects.priority (membership)` — `server/src/routes/projects.ts:148`

*inline membership test `[...].includes(priority)` - no declaring symbol*

| value | read from |
|---|---|
| `pinned` | `server/src/routes/projects.ts:148` |
| `normal` | `server/src/routes/projects.ts:148` |

> **REFACTOR: the set for `priority` is inlined at server/src/routes/projects.ts:148. Name it once (z.enum / literal union) so it has one authority.**

### `server/src/routes/system.platform (switch)` — `server/src/routes/system.ts:58`

*`switch` on `platform` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `darwin` | `server/src/routes/system.ts:59` |
| `win32` | `server/src/routes/system.ts:61` |
| `linux` | `server/src/routes/system.ts:63` |

> **REFACTOR: `platform` is a closed set enforced only by control flow at server/src/routes/system.ts:58. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `server/src/routes/thumbs.IMAGE_EXTENSIONS` — `server/src/routes/thumbs.ts:11`

*module constant `IMAGE_EXTENSIONS` used in a `.includes()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `.png` | `server/src/routes/thumbs.ts:11` |
| `.jpg` | `server/src/routes/thumbs.ts:11` |
| `.jpeg` | `server/src/routes/thumbs.ts:11` |
| `.webp` | `server/src/routes/thumbs.ts:11` |

> **REFACTOR (minor): `IMAGE_EXTENSIONS` at server/src/routes/thumbs.ts:11 names the set but does not type it. A z.enum or `as const` + `typeof IMAGE_EXTENSIONS[number]` would make a wrong value a static error rather than a runtime miss.**

### `server/src/routes/transcriptions.scope (membership)` — `server/src/routes/transcriptions.ts:890`

*inline membership test `[...].includes(scope)` - no declaring symbol*

| value | read from |
|---|---|
| `project` | `server/src/routes/transcriptions.ts:890` |
| `chapter` | `server/src/routes/transcriptions.ts:890` |

> **REFACTOR: the set for `scope` is inlined at server/src/routes/transcriptions.ts:890. Name it once (z.enum / literal union) so it has one authority.**

### `server/src/routes/video.folder (branching)` — `server/src/routes/video.ts:98`

*if/else-if chain on `folder` - its type is not a literal union, no enum, no z.enum*

| value | read from |
|---|---|
| `-chapters` | `server/src/routes/video.ts:98` |
| `recordings` | `server/src/routes/video.ts:100` |

> **REFACTOR: `folder` is a closed set enforced only by control flow at server/src/routes/video.ts:98. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.**

### `server/src/routes/video.ext (membership)` — `server/src/routes/video.ts:178`

*inline membership test `[...].includes(ext)` - no declaring symbol*

| value | read from |
|---|---|
| `.mov` | `server/src/routes/video.ts:178` |
| `.mp4` | `server/src/routes/video.ts:178` |

> **REFACTOR: the set for `ext` is inlined at server/src/routes/video.ts:178. Name it once (z.enum / literal union) so it has one authority.**

### `server/src/routes/video.ext (membership) #2` — `server/src/routes/video.ts:264`

*inline membership test `[...].includes(ext)` - no declaring symbol*

| value | read from |
|---|---|
| `.mov` | `server/src/routes/video.ts:264` |
| `.mp4` | `server/src/routes/video.ts:264` |

> **REFACTOR: the set for `ext` is inlined at server/src/routes/video.ts:264. Name it once (z.enum / literal union) so it has one authority.**

### `server/src/utils/chapterExtraction.word.toLowerCase() (membership)` — `server/src/utils/chapterExtraction.ts:208`

*inline membership test `[...].includes(word.toLowerCase())` - no declaring symbol*

| value | read from |
|---|---|
| `bmad` | `server/src/utils/chapterExtraction.ts:208` |
| `sdk` | `server/src/utils/chapterExtraction.ts:208` |
| `api` | `server/src/utils/chapterExtraction.ts:208` |
| `ai` | `server/src/utils/chapterExtraction.ts:208` |
| `prd` | `server/src/utils/chapterExtraction.ts:208` |
| `pm` | `server/src/utils/chapterExtraction.ts:208` |
| `ui` | `server/src/utils/chapterExtraction.ts:208` |
| `ux` | `server/src/utils/chapterExtraction.ts:208` |

> **REFACTOR: the set for `word.toLowerCase()` is inlined at server/src/utils/chapterExtraction.ts:208. Name it once (z.enum / literal union) so it has one authority.**

### `server/src/utils/loopback.LOOPBACK_HOSTS` — `server/src/utils/loopback.ts:13`

*module constant `LOOPBACK_HOSTS` used in a `.has()` test - one place to change, but no z.enum or literal union, so nothing checks a value against it*

| value | read from |
|---|---|
| `localhost` | `server/src/utils/loopback.ts:13` |
| `127.0.0.1` | `server/src/utils/loopback.ts:13` |
| `[::1]` | `server/src/utils/loopback.ts:13` |
| `::1` | `server/src/utils/loopback.ts:13` |

> **REFACTOR (minor): `LOOPBACK_HOSTS` at server/src/utils/loopback.ts:13 names the set but does not type it. A z.enum or `as const` + `typeof LOOPBACK_HOSTS[number]` would make a wrong value a static error rather than a runtime miss.**

### `server/src/utils/segmentOps.op.mode (membership)` — `server/src/utils/segmentOps.ts:456`

*inline membership test `[...].includes(op.mode)` - no declaring symbol*

| value | read from |
|---|---|
| `replace` | `server/src/utils/segmentOps.ts:456` |
| `insert` | `server/src/utils/segmentOps.ts:456` |
| `reorder` | `server/src/utils/segmentOps.ts:456` |
| `delete` | `server/src/utils/segmentOps.ts:456` |
| `send` | `server/src/utils/segmentOps.ts:456` |

> **REFACTOR: the set for `op.mode` is inlined at server/src/utils/segmentOps.ts:456. Name it once (z.enum / literal union) so it has one authority.**

> 4 comparison(s) against vocabularies this app does not own (DOM key names, HTTP headers, library internals) were **not** treated as closed sets and carry no refactor advice: `client/src/components/shared/BatchToolbar.e.key (branching)` (the subject is a property declared by TypeScript's lib or a package), `client/src/components/shared/EditableFileRow.e.key (branching)` (the subject is a property declared by TypeScript's lib or a package), `server/src/routes/projects.parts.length (branching)` (the subject is a property declared by TypeScript's lib or a package), `server/src/utils/llmVerification.parts.length (branching)` (the subject is a property declared by TypeScript's lib or a package).

## Shapes

### `client/src/App.NamingState` — interface — `client/src/App.tsx:99-105`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `client/src/App.tsx:100` |
| `sequence` | `string` | — | `client/src/App.tsx:101` |
| `name` | `string` | — | `client/src/App.tsx:102` |
| `tags` | `string[]` | — | `client/src/App.tsx:103` |
| `customTag` | `string` | — | `client/src/App.tsx:104` |

### `client/src/components/ApiExplorer.ParamValues` — interface — `client/src/components/ApiExplorer.tsx:14-17`

| field | type | default | at |
|---|---|---|---|
| `[key: string]` | `any` | — | `client/src/components/ApiExplorer.tsx:16` |

### `client/src/components/ApiExplorer.ApiResponse` — interface — `client/src/components/ApiExplorer.tsx:19-25`

| field | type | default | at |
|---|---|---|---|
| `status` | `number` | — | `client/src/components/ApiExplorer.tsx:20` |
| `statusText` | `string` | — | `client/src/components/ApiExplorer.tsx:21` |
| `data` | `any` | — | `client/src/components/ApiExplorer.tsx:23` |
| `error` | `?: string` | — | `client/src/components/ApiExplorer.tsx:24` |

### `client/src/components/ApiExplorer.ApiExplorerProps` — interface — `client/src/components/ApiExplorer.tsx:27-29`

| field | type | default | at |
|---|---|---|---|
| `currentProject` | `?: string` | — | `client/src/components/ApiExplorer.tsx:28` |

### `client/src/components/AssetsPage.PairedAsset` — interface — `client/src/components/AssetsPage.tsx:32-42`

| field | type | default | at |
|---|---|---|---|
| `baseFilename` | `string` | — | `client/src/components/AssetsPage.tsx:33` |
| `image` | `ImageAsset \| null → shared/types.ImageAsset` | — | `client/src/components/AssetsPage.tsx:34` |
| `prompt` | `PromptAsset \| null → shared/types.PromptAsset` | — | `client/src/components/AssetsPage.tsx:35` |
| `chapter` | `string` | — | `client/src/components/AssetsPage.tsx:37` |
| `sequence` | `string` | — | `client/src/components/AssetsPage.tsx:38` |
| `imageOrder` | `string` | — | `client/src/components/AssetsPage.tsx:39` |
| `variant` | `string \| null` | — | `client/src/components/AssetsPage.tsx:40` |
| `label` | `string` | — | `client/src/components/AssetsPage.tsx:41` |

### `client/src/components/AssetsPage.AssignmentState` — interface — `client/src/components/AssetsPage.tsx:77-82`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `client/src/components/AssetsPage.tsx:78` |
| `sequence` | `string` | — | `client/src/components/AssetsPage.tsx:79` |
| `variant` | `VariantOption → client/src/components/AssetsPage.VariantOption` | — | `client/src/components/AssetsPage.tsx:80` |
| `label` | `string` | — | `client/src/components/AssetsPage.tsx:81` |

### `client/src/components/AssetsPage.ImageCardProps` — interface — `client/src/components/AssetsPage.tsx:1376-1391`

| field | type | default | at |
|---|---|---|---|
| `image` | `ImageInfo → shared/types.ImageInfo` | — | `client/src/components/AssetsPage.tsx:1377` |
| `onAssign` | `() => void` | — | `client/src/components/AssetsPage.tsx:1378` |
| `onDelete` | `() => void` | — | `client/src/components/AssetsPage.tsx:1379` |
| `isAssigning` | `boolean` | — | `client/src/components/AssetsPage.tsx:1380` |
| `isDeleting` | `boolean` | — | `client/src/components/AssetsPage.tsx:1381` |
| `canAssign` | `boolean` | — | `client/src/components/AssetsPage.tsx:1382` |
| `shiftHeld` | `boolean` | — | `client/src/components/AssetsPage.tsx:1383` |
| `onPreviewEnter` | `(image: { url: string; filename: string; size: number; timestamp: string }, e: React.MouseEvent) => void → React (@types/react), MouseEvent (@types/react)` | — | `client/src/components/AssetsPage.tsx:1384` |
| `onPreviewMove` | `(e: React.MouseEvent) => void → React (@types/react), MouseEvent (@types/react)` | — | `client/src/components/AssetsPage.tsx:1388` |
| `onPreviewLeave` | `() => void` | — | `client/src/components/AssetsPage.tsx:1389` |
| `thumbnailSize` | `ThumbnailSize → client/src/components/AssetsPage.ThumbnailSize` | — | `client/src/components/AssetsPage.tsx:1390` |

### `client/src/components/ChapterContextPanel.ChapterContextPanelProps` — interface — `client/src/components/ChapterContextPanel.tsx:6-8`

| field | type | default | at |
|---|---|---|---|
| `recordings` | `RecordingFile[] → shared/types.RecordingFile` | — | `client/src/components/ChapterContextPanel.tsx:7` |

### `client/src/components/ChapterContextPanel.ChapterSummary` — interface — `client/src/components/ChapterContextPanel.tsx:10-13`

| field | type | default | at |
|---|---|---|---|
| `number` | `string` | — | `client/src/components/ChapterContextPanel.tsx:11` |
| `name` | `string` | — | `client/src/components/ChapterContextPanel.tsx:12` |

### `client/src/components/ChapterHelpPanel.HelpSectionProps` — interface — `client/src/components/ChapterHelpPanel.tsx:166-171`

| field | type | default | at |
|---|---|---|---|
| `title` | `string` | — | `client/src/components/ChapterHelpPanel.tsx:167` |
| `expanded` | `boolean` | — | `client/src/components/ChapterHelpPanel.tsx:168` |
| `onToggle` | `() => void` | — | `client/src/components/ChapterHelpPanel.tsx:169` |
| `children` | `React.ReactNode → React (@types/react), ReactNode (@types/react)` | — | `client/src/components/ChapterHelpPanel.tsx:170` |

### `client/src/components/ChapterPanel.ChapterInfo` — interface — `client/src/components/ChapterPanel.tsx:6-12`

| field | type | default | at |
|---|---|---|---|
| `chapterKey` | `string` | — | `client/src/components/ChapterPanel.tsx:7` |
| `name` | `string` | — | `client/src/components/ChapterPanel.tsx:8` |
| `title` | `?: string` | — | `client/src/components/ChapterPanel.tsx:9` |
| `startTime` | `number` | — | `client/src/components/ChapterPanel.tsx:10` |
| `fileCount` | `number` | — | `client/src/components/ChapterPanel.tsx:11` |

### `client/src/components/ChapterPanel.ChapterPanelProps` — interface — `client/src/components/ChapterPanel.tsx:14-18`

| field | type | default | at |
|---|---|---|---|
| `chapters` | `ChapterInfo[] → client/src/components/ChapterPanel.ChapterInfo` | — | `client/src/components/ChapterPanel.tsx:15` |
| `currentChapter` | `string \| null` | — | `client/src/components/ChapterPanel.tsx:16` |
| `onChapterClick` | `(chapterKey: string) => void` | — | `client/src/components/ChapterPanel.tsx:17` |

### `client/src/components/ClipboardPasteModal.ClipboardPasteModalProps` — interface — `client/src/components/ClipboardPasteModal.tsx:4-12`

| field | type | default | at |
|---|---|---|---|
| `imageData` | `string` | — | `client/src/components/ClipboardPasteModal.tsx:5` |
| `previewFilename` | `string` | — | `client/src/components/ClipboardPasteModal.tsx:6` |
| `onAssign` | `() => void` | — | `client/src/components/ClipboardPasteModal.tsx:7` |
| `onSaveToIncoming` | `() => void` | — | `client/src/components/ClipboardPasteModal.tsx:8` |
| `onCancel` | `() => void` | — | `client/src/components/ClipboardPasteModal.tsx:9` |
| `isAssigning` | `boolean` | — | `client/src/components/ClipboardPasteModal.tsx:10` |
| `isSavingToIncoming` | `boolean` | — | `client/src/components/ClipboardPasteModal.tsx:11` |

### `client/src/components/ConfigPanel.ConfigPanelProps` — interface — `client/src/components/ConfigPanel.tsx:250-253`

| field | type | default | at |
|---|---|---|---|
| `focusSection` | `?: ConfigFocusSection → client/src/App.ConfigFocusSection` | — | `client/src/components/ConfigPanel.tsx:251` |
| `onFocusSectionHandled` | `?: () => void` | — | `client/src/components/ConfigPanel.tsx:252` |

### `client/src/components/ConnectionIndicator.ConnectionIndicatorProps` — interface — `client/src/components/ConnectionIndicator.tsx:5-8`

| field | type | default | at |
|---|---|---|---|
| `isConnected` | `boolean` | — | `client/src/components/ConnectionIndicator.tsx:6` |
| `isReconnecting` | `boolean` | — | `client/src/components/ConnectionIndicator.tsx:7` |

### `client/src/components/ContextRefusedBanner.ContextRefusedBannerProps` — interface — `client/src/components/ContextRefusedBanner.tsx:5-8`

| field | type | default | at |
|---|---|---|---|
| `refused` | `ContextRefusal → shared/contextSchemas.ContextRefusal` | — | `client/src/components/ContextRefusedBanner.tsx:6` |
| `onDismiss` | `() => void` | — | `client/src/components/ContextRefusedBanner.tsx:7` |

### `client/src/components/DeveloperDrawer.DeveloperDrawerProps` — interface — `client/src/components/DeveloperDrawer.tsx:29-32`

| field | type | default | at |
|---|---|---|---|
| `isOpen` | `boolean` | — | `client/src/components/DeveloperDrawer.tsx:30` |
| `onClose` | `() => void` | — | `client/src/components/DeveloperDrawer.tsx:31` |

### `client/src/components/DiscardModal.DiscardModalProps` — interface — `client/src/components/DiscardModal.tsx:3-7`

| field | type | default | at |
|---|---|---|---|
| `remainingCount` | `number` | — | `client/src/components/DiscardModal.tsx:4` |
| `onConfirm` | `() => void` | — | `client/src/components/DiscardModal.tsx:5` |
| `onCancel` | `() => void` | — | `client/src/components/DiscardModal.tsx:6` |

### `client/src/components/FileCard.FileCardProps` — interface — `client/src/components/FileCard.tsx:14-30`

| field | type | default | at | note |
|---|---|---|---|---|
| `file` | `FileInfo → shared/types.FileInfo` | — | `client/src/components/FileCard.tsx:15` |  |
| `namingState` | `NamingState → client/src/App.NamingState` | — | `client/src/components/FileCard.tsx:16` |  |
| `onRenamed` | `(result?: { discardOthers: boolean; summary: string }) => void` | — | `client/src/components/FileCard.tsx:22` | FR-174: called after the take landed. `discardOthers` says which button was pressed — |
| `otherIncomingCount` | `?: number` | — | `client/src/components/FileCard.tsx:24` | FR-174: how many OTHER incoming files there are. 0 → one plain Rename button (nothing to discard). |
| `onDiscarded` | `() => void` | — | `client/src/components/FileCard.tsx:25` |  |
| `takeRank` | `?: 'best' \| 'good' \| null` | — | `client/src/components/FileCard.tsx:26` |  |
| `pickOrder` | `?: number \| null` | — | `client/src/components/FileCard.tsx:28` | CT-0107 R6: this take's place in the "send several" pick order (1-based), or null when not picked. |
| `onTogglePick` | `?: () => void` | — | `client/src/components/FileCard.tsx:29` |  |

### `client/src/components/HeaderDropdown.DropdownItem` — interface — `client/src/components/HeaderDropdown.tsx:6-11`

| field | type | default | at |
|---|---|---|---|
| `label` | `string` | — | `client/src/components/HeaderDropdown.tsx:7` |
| `icon` | `ReactNode → ReactNode (react)` | — | `client/src/components/HeaderDropdown.tsx:8` |
| `onClick` | `() => void` | — | `client/src/components/HeaderDropdown.tsx:9` |
| `dividerBefore` | `?: boolean` | — | `client/src/components/HeaderDropdown.tsx:10` |

### `client/src/components/HeaderDropdown.HeaderDropdownProps` — interface — `client/src/components/HeaderDropdown.tsx:13-17`

| field | type | default | at |
|---|---|---|---|
| `trigger` | `ReactNode → ReactNode (react)` | — | `client/src/components/HeaderDropdown.tsx:14` |
| `items` | `DropdownItem[] → client/src/components/HeaderDropdown.DropdownItem` | — | `client/src/components/HeaderDropdown.tsx:15` |
| `align` | `?: 'left' \| 'right'` | — | `client/src/components/HeaderDropdown.tsx:16` |

### `client/src/components/HoldDeleteModal.HoldDeleteModalProps` — interface — `client/src/components/HoldDeleteModal.tsx:9-21`

| field | type | default | at |
|---|---|---|---|
| `isOpen` | `boolean` | — | `client/src/components/HoldDeleteModal.tsx:10` |
| `onClose` | `() => void` | — | `client/src/components/HoldDeleteModal.tsx:11` |
| `onConfirm` | `() => void` | — | `client/src/components/HoldDeleteModal.tsx:12` |
| `target` | `'local' \| 'holding'` | — | `client/src/components/HoldDeleteModal.tsx:13` |
| `projectCode` | `string` | — | `client/src/components/HoldDeleteModal.tsx:14` |
| `folderName` | `string` | — | `client/src/components/HoldDeleteModal.tsx:15` |
| `bytesFreed` | `number` | — | `client/src/components/HoldDeleteModal.tsx:16` |
| `targetPath` | `string` | — | `client/src/components/HoldDeleteModal.tsx:17` |
| `verification` | `HoldVerification \| null → shared/types.HoldVerification` | — | `client/src/components/HoldDeleteModal.tsx:18` |
| `isLoading` | `?: boolean` | — | `client/src/components/HoldDeleteModal.tsx:19` |
| `errorMessage` | `?: string \| null` | — | `client/src/components/HoldDeleteModal.tsx:20` |

### `client/src/components/ImagePreviewOverlay.LegacyPreviewImage` — interface — `client/src/components/ImagePreviewOverlay.tsx:6-11`

| field | type | default | at |
|---|---|---|---|
| `url` | `string` | — | `client/src/components/ImagePreviewOverlay.tsx:7` |
| `filename` | `string` | — | `client/src/components/ImagePreviewOverlay.tsx:8` |
| `size` | `number` | — | `client/src/components/ImagePreviewOverlay.tsx:9` |
| `timestamp` | `string` | — | `client/src/components/ImagePreviewOverlay.tsx:10` |

### `client/src/components/ImagePreviewOverlay.ImagePreviewOverlayProps` — interface — `client/src/components/ImagePreviewOverlay.tsx:13-17`

| field | type | default | at |
|---|---|---|---|
| `image` | `?: LegacyPreviewImage \| null → client/src/components/ImagePreviewOverlay.LegacyPreviewImage` | — | `client/src/components/ImagePreviewOverlay.tsx:14` |
| `content` | `?: PreviewContent → client/src/hooks/useShiftHover.PreviewContent` | — | `client/src/components/ImagePreviewOverlay.tsx:15` |
| `position` | `{ x: number; y: number }` | — | `client/src/components/ImagePreviewOverlay.tsx:16` |

### `client/src/components/ImagePreviewOverlay.ImagePreviewOverlayProps.position` — type — `client/src/components/ImagePreviewOverlay.tsx:16`

| field | type | default | at |
|---|---|---|---|
| `x` | `number` | — | `client/src/components/ImagePreviewOverlay.tsx:16` |
| `y` | `number` | — | `client/src/components/ImagePreviewOverlay.tsx:16` |

### `client/src/components/InboxPage.SelectedFile` — interface — `client/src/components/InboxPage.tsx:55-58`

| field | type | default | at |
|---|---|---|---|
| `subfolder` | `string` | — | `client/src/components/InboxPage.tsx:56` |
| `filename` | `string` | — | `client/src/components/InboxPage.tsx:57` |

### `client/src/components/IncomingVideoModal.IncomingVideoModalProps` — interface — `client/src/components/IncomingVideoModal.tsx:17-20`

| field | type | default | at |
|---|---|---|---|
| `file` | `FileInfo → shared/types.FileInfo` | — | `client/src/components/IncomingVideoModal.tsx:18` |
| `onClose` | `() => void` | — | `client/src/components/IncomingVideoModal.tsx:19` |

### `client/src/components/ManagePanel.ChapterGroup` — interface — `client/src/components/ManagePanel.tsx:33-38`

| field | type | default | at |
|---|---|---|---|
| `chapterKey` | `string` | — | `client/src/components/ManagePanel.tsx:34` |
| `title` | `string` | — | `client/src/components/ManagePanel.tsx:35` |
| `files` | `RecordingFile[] → shared/types.RecordingFile` | — | `client/src/components/ManagePanel.tsx:36` |
| `totalSize` | `number` | — | `client/src/components/ManagePanel.tsx:37` |

### `client/src/components/ManagePanel.ManagePanelProps` — interface — `client/src/components/ManagePanel.tsx:89-92`

| field | type | default | at |
|---|---|---|---|
| `initialTool` | `?: string \| null` | — | `client/src/components/ManagePanel.tsx:90` |
| `onToolActivated` | `?: () => void` | — | `client/src/components/ManagePanel.tsx:91` |

### `client/src/components/MicCheckSnapshot.VerdictRowData` — interface — `client/src/components/MicCheckSnapshot.tsx:41-46`

| field | type | default | at |
|---|---|---|---|
| `key` | `string` | — | `client/src/components/MicCheckSnapshot.tsx:42` |
| `label` | `string` | — | `client/src/components/MicCheckSnapshot.tsx:43` |
| `reading` | `Reading → client/src/utils/micGrading.Reading` | — | `client/src/components/MicCheckSnapshot.tsx:44` |
| `track` | `TrackSpec → client/src/utils/micZones.TrackSpec` | — | `client/src/components/MicCheckSnapshot.tsx:45` |

### `client/src/components/NamingControls.NamingControlsProps` — interface — `client/src/components/NamingControls.tsx:29-37`

| field | type | default | at |
|---|---|---|---|
| `namingState` | `NamingState → client/src/App.NamingState` | — | `client/src/components/NamingControls.tsx:30` |
| `updateNaming` | `(field: keyof NamingState, value: string \| string[]) => void → client/src/App.NamingState` | — | `client/src/components/NamingControls.tsx:31` |
| `onNewChapter` | `() => void` | — | `client/src/components/NamingControls.tsx:32` |
| `availableTags` | `?: string[]` | — | `client/src/components/NamingControls.tsx:33` |
| `commonNames` | `?: CommonName[] → shared/types.CommonName` | — | `client/src/components/NamingControls.tsx:34` |
| `newChapterClickCount` | `?: number` | — | `client/src/components/NamingControls.tsx:35` |
| `onAddCommonName` | `?: () => void` | — | `client/src/components/NamingControls.tsx:36` |

### `client/src/components/NewProjectForm.NewProjectFormProps` — interface — `client/src/components/NewProjectForm.tsx:15-20`

| field | type | default | at |
|---|---|---|---|
| `existingNames` | `string[]` | — | `client/src/components/NewProjectForm.tsx:16` |
| `pending` | `boolean` | — | `client/src/components/NewProjectForm.tsx:17` |
| `onCreate` | `(fullName: string, ships: ProjectShips) => void → shared/types.ProjectShips` | — | `client/src/components/NewProjectForm.tsx:18` |
| `onCancel` | `() => void` | — | `client/src/components/NewProjectForm.tsx:19` |

### `client/src/components/ProjectDeleteModal.ProjectDeleteModalProps` — interface — `client/src/components/ProjectDeleteModal.tsx:8-16`

| field | type | default | at |
|---|---|---|---|
| `isOpen` | `boolean` | — | `client/src/components/ProjectDeleteModal.tsx:9` |
| `onClose` | `() => void` | — | `client/src/components/ProjectDeleteModal.tsx:10` |
| `onConfirm` | `(confirmationCode: string) => void` | — | `client/src/components/ProjectDeleteModal.tsx:11` |
| `project` | `ProjectStats → shared/types.ProjectStats` | — | `client/src/components/ProjectDeleteModal.tsx:12` |
| `diskBytes` | `?: number` | — | `client/src/components/ProjectDeleteModal.tsx:13` |
| `isLoading` | `?: boolean` | — | `client/src/components/ProjectDeleteModal.tsx:14` |
| `errorMessage` | `?: string \| null` | — | `client/src/components/ProjectDeleteModal.tsx:15` |

### `client/src/components/ProjectDrawer.ProjectDrawerProps` — interface — `client/src/components/ProjectDrawer.tsx:38-41`

| field | type | default | at |
|---|---|---|---|
| `project` | `ProjectStats \| null → shared/types.ProjectStats` | — | `client/src/components/ProjectDrawer.tsx:39` |
| `onClose` | `() => void` | — | `client/src/components/ProjectDrawer.tsx:40` |

### `client/src/components/ProjectListToolbar.ProjectListToolbarProps` — interface — `client/src/components/ProjectListToolbar.tsx:32-45`

| field | type | default | at |
|---|---|---|---|
| `totalCount` | `number` | — | `client/src/components/ProjectListToolbar.tsx:33` |
| `filteredCount` | `number` | — | `client/src/components/ProjectListToolbar.tsx:34` |
| `searchQuery` | `string` | — | `client/src/components/ProjectListToolbar.tsx:35` |
| `onSearchChange` | `(query: string) => void` | — | `client/src/components/ProjectListToolbar.tsx:36` |
| `activeStages` | `Set<string>` | — | `client/src/components/ProjectListToolbar.tsx:37` |
| `onStageToggle` | `(stage: string) => void` | — | `client/src/components/ProjectListToolbar.tsx:38` |
| `activePreset` | `string` | — | `client/src/components/ProjectListToolbar.tsx:39` |
| `onPresetChange` | `(preset: string) => void` | — | `client/src/components/ProjectListToolbar.tsx:40` |
| `diskColumnsEnabled` | `?: boolean` | — | `client/src/components/ProjectListToolbar.tsx:42` |
| `onDiskToggle` | `?: () => void` | — | `client/src/components/ProjectListToolbar.tsx:43` |
| `diskScanPending` | `?: boolean` | — | `client/src/components/ProjectListToolbar.tsx:44` |

### `client/src/components/ProjectStatsPopup.Props` — interface — `client/src/components/ProjectStatsPopup.tsx:17-20`

| field | type | default | at |
|---|---|---|---|
| `project` | `ProjectStats → shared/types.ProjectStats` | — | `client/src/components/ProjectStatsPopup.tsx:18` |
| `onClose` | `() => void` | — | `client/src/components/ProjectStatsPopup.tsx:19` |

### `client/src/components/ProjectsPanel.ProjectsPanelProps` — interface — `client/src/components/ProjectsPanel.tsx:36-42`

| field | type | default | at |
|---|---|---|---|
| `onNavigateToTab` | `?: (tab: any) => void` | — | `client/src/components/ProjectsPanel.tsx:38` |
| `onNavigateToStorage` | `?: (projectCode: string) => void` | — | `client/src/components/ProjectsPanel.tsx:41` |

### `client/src/components/RecentlyNamedStrip.RecentlyNamedStripProps` — interface — `client/src/components/RecentlyNamedStrip.tsx:14-19`

| field | type | default | at |
|---|---|---|---|
| `renames` | `RecentRename[] → shared/types.RecentRename` | — | `client/src/components/RecentlyNamedStrip.tsx:15` |
| `projectCode` | `string` | — | `client/src/components/RecentlyNamedStrip.tsx:16` |
| `onUndo` | `(id: string) => void` | — | `client/src/components/RecentlyNamedStrip.tsx:17` |
| `undoPending` | `boolean` | — | `client/src/components/RecentlyNamedStrip.tsx:18` |

### `client/src/components/RecordingVideoModal.RecordingVideoModalProps` — interface — `client/src/components/RecordingVideoModal.tsx:17-28`

| field | type | default | at | note |
|---|---|---|---|---|
| `filename` | `string` | — | `client/src/components/RecordingVideoModal.tsx:18` |  |
| `duration` | `?: number` | — | `client/src/components/RecordingVideoModal.tsx:19` |  |
| `size` | `?: number` | — | `client/src/components/RecordingVideoModal.tsx:20` |  |
| `onClose` | `() => void` | — | `client/src/components/RecordingVideoModal.tsx:21` |  |
| `onPrevious` | `?: () => void` | — | `client/src/components/RecordingVideoModal.tsx:23` | B069: Navigate to previous recording |
| `onNext` | `?: () => void` | — | `client/src/components/RecordingVideoModal.tsx:25` | B069: Navigate to next recording |
| `position` | `?: { current: number; total: number }` | — | `client/src/components/RecordingVideoModal.tsx:27` | B069: Current position in the list |

### `client/src/components/RecordingVideoModal.RecordingVideoModalProps.position` — type — `client/src/components/RecordingVideoModal.tsx:27`

| field | type | default | at |
|---|---|---|---|
| `current` | `number` | — | `client/src/components/RecordingVideoModal.tsx:27` |
| `total` | `number` | — | `client/src/components/RecordingVideoModal.tsx:27` |

### `client/src/components/RecordingsView.ChapterGroup` — interface — `client/src/components/RecordingsView.tsx:57-63`

| field | type | default | at |
|---|---|---|---|
| `files` | `RecordingFile[] → shared/types.RecordingFile` | — | `client/src/components/RecordingsView.tsx:58` |
| `activeCount` | `number` | — | `client/src/components/RecordingsView.tsx:59` |
| `safeCount` | `number` | — | `client/src/components/RecordingsView.tsx:60` |
| `parkedCount` | `number` | — | `client/src/components/RecordingsView.tsx:61` |
| `totalDuration` | `number` | — | `client/src/components/RecordingsView.tsx:62` |

### `client/src/components/RecordingsView.ChapterGroupWithTiming` — interface — `client/src/components/RecordingsView.tsx:66-69`

*extends* `ChapterGroup`

| field | type | default | at |
|---|---|---|---|
| `chapterKey` | `string` | — | `client/src/components/RecordingsView.tsx:67` |
| `startTime` | `number` | — | `client/src/components/RecordingsView.tsx:68` |

### `client/src/components/SendSeveralBar.SendSeveralBarProps` — interface — `client/src/components/SendSeveralBar.tsx:5-13`

| field | type | default | at | note |
|---|---|---|---|---|
| `picked` | `string[]` | — | `client/src/components/SendSeveralBar.tsx:7` | Paths of the picked inbox takes, in pick order. |
| `chapter` | `string` | — | `client/src/components/SendSeveralBar.tsx:8` |  |
| `name` | `string` | — | `client/src/components/SendSeveralBar.tsx:9` |  |
| `tags` | `string[]` | — | `client/src/components/SendSeveralBar.tsx:10` |  |
| `onSent` | `(paths: string[]) => void` | — | `client/src/components/SendSeveralBar.tsx:11` |  |
| `onClear` | `() => void` | — | `client/src/components/SendSeveralBar.tsx:12` |  |

### `client/src/components/ThumbsPage.PreviewData` — interface — `client/src/components/ThumbsPage.tsx:34-39`

| field | type | default | at |
|---|---|---|---|
| `src` | `string` | — | `client/src/components/ThumbsPage.tsx:35` |
| `name` | `string` | — | `client/src/components/ThumbsPage.tsx:36` |
| `x` | `number` | — | `client/src/components/ThumbsPage.tsx:37` |
| `y` | `number` | — | `client/src/components/ThumbsPage.tsx:38` |

### `client/src/components/TranscriptModal.TranscriptContentResponseExtended` — interface — `client/src/components/TranscriptModal.tsx:11-19`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `client/src/components/TranscriptModal.tsx:12` |
| `content` | `string` | — | `client/src/components/TranscriptModal.tsx:13` |
| `formats` | `?: { txt: boolean; srt: boolean; }` | — | `client/src/components/TranscriptModal.tsx:14` |
| `activeFormat` | `?: 'txt' \| 'srt'` | — | `client/src/components/TranscriptModal.tsx:18` |

### `client/src/components/TranscriptModal.TranscriptContentResponseExtended.formats` — type — `client/src/components/TranscriptModal.tsx:14-17`

| field | type | default | at |
|---|---|---|---|
| `txt` | `boolean` | — | `client/src/components/TranscriptModal.tsx:15` |
| `srt` | `boolean` | — | `client/src/components/TranscriptModal.tsx:16` |

### `client/src/components/TranscriptModal.TranscriptModalProps` — interface — `client/src/components/TranscriptModal.tsx:21-24`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `client/src/components/TranscriptModal.tsx:22` |
| `onClose` | `() => void` | — | `client/src/components/TranscriptModal.tsx:23` |

### `client/src/components/TranscriptSyncModal.Props` — interface — `client/src/components/TranscriptSyncModal.tsx:7-11`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `string` | — | `client/src/components/TranscriptSyncModal.tsx:8` |
| `projectPath` | `string` | — | `client/src/components/TranscriptSyncModal.tsx:9` |
| `onClose` | `() => void` | — | `client/src/components/TranscriptSyncModal.tsx:10` |

### `client/src/components/TranscriptSyncPanel.Props` — interface — `client/src/components/TranscriptSyncPanel.tsx:18-28`

| field | type | default | at | note |
|---|---|---|---|---|
| `projectCode` | `string` | — | `client/src/components/TranscriptSyncPanel.tsx:19` |  |
| `segmentName` | `string \| null` | — | `client/src/components/TranscriptSyncPanel.tsx:20` |  |
| `chapterName` | `?: string \| null` | — | `client/src/components/TranscriptSyncPanel.tsx:21` |  |
| `srtUrl` | `?: string \| null` | — | `client/src/components/TranscriptSyncPanel.tsx:23` | Direct URL to an SRT file — bypasses segment/chapter API lookup |
| `currentTime` | `number` | — | `client/src/components/TranscriptSyncPanel.tsx:24` |  |
| `onSeek` | `(time: number) => void` | — | `client/src/components/TranscriptSyncPanel.tsx:25` |  |
| `isCollapsed` | `boolean` | — | `client/src/components/TranscriptSyncPanel.tsx:26` |  |
| `onToggleCollapse` | `() => void` | — | `client/src/components/TranscriptSyncPanel.tsx:27` |  |

### `client/src/components/TranscriptionProgressBar.TranscriptionProgressBarProps` — interface — `client/src/components/TranscriptionProgressBar.tsx:7-9`

| field | type | default | at |
|---|---|---|---|
| `transcriptionData` | `TranscriptionsResponse \| undefined → shared/types.TranscriptionsResponse` | — | `client/src/components/TranscriptionProgressBar.tsx:8` |

### `client/src/components/VideoTranscriptModal.VideoTranscriptModalProps` — interface — `client/src/components/VideoTranscriptModal.tsx:9-11`

| field | type | default | at |
|---|---|---|---|
| `onClose` | `() => void` | — | `client/src/components/VideoTranscriptModal.tsx:10` |

### `client/src/components/VideoTranscriptModal.CombinedTranscriptResponse` — interface — `client/src/components/VideoTranscriptModal.tsx:13-19`

| field | type | default | at |
|---|---|---|---|
| `chapters` | `{ chapter: string; title: string; content: string; }[]` | — | `client/src/components/VideoTranscriptModal.tsx:14` |

### `client/src/components/WatchPage.ChapterGroup` — interface — `client/src/components/WatchPage.tsx:82-88`

| field | type | default | at |
|---|---|---|---|
| `chapterKey` | `string` | — | `client/src/components/WatchPage.tsx:83` |
| `title` | `string` | — | `client/src/components/WatchPage.tsx:84` |
| `files` | `RecordingFile[] → shared/types.RecordingFile` | — | `client/src/components/WatchPage.tsx:85` |
| `totalDuration` | `number` | — | `client/src/components/WatchPage.tsx:86` |
| `startTime` | `number` | — | `client/src/components/WatchPage.tsx:87` |

### `client/src/components/WatchPage.VideoMeta` — interface — `client/src/components/WatchPage.tsx:158-166`

| field | type | default | at |
|---|---|---|---|
| `url` | `string` | — | `client/src/components/WatchPage.tsx:159` |
| `title` | `string` | — | `client/src/components/WatchPage.tsx:160` |
| `isChapter` | `?: boolean` | — | `client/src/components/WatchPage.tsx:161` |
| `chapterKey` | `?: string` | — | `client/src/components/WatchPage.tsx:162` |
| `chapterLabel` | `?: string` | — | `client/src/components/WatchPage.tsx:163` |
| `segmentName` | `?: string` | — | `client/src/components/WatchPage.tsx:164` |
| `chapterFiles` | `?: RecordingFile[] → shared/types.RecordingFile` | — | `client/src/components/WatchPage.tsx:165` |

### `client/src/components/shared/BatchToolbar.BatchToolbarProps` — interface — `client/src/components/shared/BatchToolbar.tsx:12-24`

| field | type | default | at | note |
|---|---|---|---|---|
| `selectedCount` | `number` | — | `client/src/components/shared/BatchToolbar.tsx:13` |  |
| `selectedChapterInfo` | `string` | — | `client/src/components/shared/BatchToolbar.tsx:14` |  |
| `onRename` | `(newName: string) => void` | — | `client/src/components/shared/BatchToolbar.tsx:15` |  |
| `onMoveToChapter` | `(chapter: string) => void` | — | `client/src/components/shared/BatchToolbar.tsx:16` |  |
| `onAddTag` | `(tag: string) => void` | — | `client/src/components/shared/BatchToolbar.tsx:17` |  |
| `onRemoveTag` | `(tag: string) => void` | — | `client/src/components/shared/BatchToolbar.tsx:18` |  |
| `onSplitHere` | `() => void` | — | `client/src/components/shared/BatchToolbar.tsx:19` |  |
| `onDeselectAll` | `() => void` | — | `client/src/components/shared/BatchToolbar.tsx:20` |  |
| `availableTags` | `?: string[]` | — | `client/src/components/shared/BatchToolbar.tsx:21` |  |
| `selectedTags` | `?: string[]` | — | `client/src/components/shared/BatchToolbar.tsx:23` | Tags present in the current selection, for the remove-tag popover |

### `client/src/components/shared/ConfirmationModal.ConfirmationModalProps` — interface — `client/src/components/shared/ConfirmationModal.tsx:8-30`

| field | type | default | at | note |
|---|---|---|---|---|
| `title` | `string` | — | `client/src/components/shared/ConfirmationModal.tsx:10` | Modal title |
| `message` | `string` | — | `client/src/components/shared/ConfirmationModal.tsx:12` | Main message/question |
| `files` | `?: string[]` | — | `client/src/components/shared/ConfirmationModal.tsx:14` | Optional list of files to show |
| `filesLabel` | `?: string` | — | `client/src/components/shared/ConfirmationModal.tsx:16` | Heading above the file list (default: "Files to process:") |
| `maxFilesShown` | `?: number` | — | `client/src/components/shared/ConfirmationModal.tsx:18` | How many files to list before collapsing to "... and N more" (default: 3) |
| `warning` | `?: string` | — | `client/src/components/shared/ConfirmationModal.tsx:20` | Optional warning message |
| `confirmText` | `?: string` | — | `client/src/components/shared/ConfirmationModal.tsx:22` | Confirm button text (default: "Continue") |
| `cancelText` | `?: string` | — | `client/src/components/shared/ConfirmationModal.tsx:24` | Cancel button text (default: "Cancel") |
| `variant` | `?: 'primary' \| 'danger' \| 'warning'` | — | `client/src/components/shared/ConfirmationModal.tsx:26` | Confirm button color variant |
| `onConfirm` | `() => void` | — | `client/src/components/shared/ConfirmationModal.tsx:28` | Callbacks |
| `onCancel` | `() => void` | — | `client/src/components/shared/ConfirmationModal.tsx:29` |  |

### `client/src/components/shared/DictionaryQuickAdd.DictionaryQuickAddProps` — interface — `client/src/components/shared/DictionaryQuickAdd.tsx:5-11`

| field | type | default | at |
|---|---|---|---|
| `globalWords` | `string[]` | — | `client/src/components/shared/DictionaryQuickAdd.tsx:6` |
| `projectWords` | `string[]` | — | `client/src/components/shared/DictionaryQuickAdd.tsx:7` |
| `projectCode` | `string \| null` | — | `client/src/components/shared/DictionaryQuickAdd.tsx:8` |
| `onAddGlobal` | `(word: string) => Promise<void>` | — | `client/src/components/shared/DictionaryQuickAdd.tsx:9` |
| `onAddProject` | `(word: string) => Promise<void>` | — | `client/src/components/shared/DictionaryQuickAdd.tsx:10` |

### `client/src/components/shared/EditableFileRow.EditableFileRowProps` — interface — `client/src/components/shared/EditableFileRow.tsx:19-43`

| field | type | default | at | note |
|---|---|---|---|---|
| `recording` | `RecordingFile → shared/types.RecordingFile` | — | `client/src/components/shared/EditableFileRow.tsx:20` |  |
| `isSelected` | `boolean` | — | `client/src/components/shared/EditableFileRow.tsx:21` |  |
| `onToggleSelect` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:22` |  |
| `onInlineRename` | `(filename: string, field: 'chapter' \| 'name', newValue: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:23` |  |
| `onTagRemove` | `(filename: string, tag: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:24` |  |
| `onTagAdd` | `?: (filename: string, tag: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:26` | Add a tag after recording (2026-10-12, David: "visually edit tags"). Options: suggested first. |
| `tagOptions` | `?: string[]` | — | `client/src/components/shared/EditableFileRow.tsx:27` |  |
| `onPlay` | `(recording: RecordingFile) => void → shared/types.RecordingFile` | — | `client/src/components/shared/EditableFileRow.tsx:28` |  |
| `onSplitHere` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:29` |  |
| `onPark` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:30` |  |
| `onSafe` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:31` |  |
| `onRestore` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:32` |  |
| `onUnpark` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:33` |  |
| `onDelete` | `(filename: string) => void` | — | `client/src/components/shared/EditableFileRow.tsx:35` | FR-156: Trash the recording and its sibling artifacts (shows a confirmation first) |
| `transcriptionBadge` | `?: ReactNode → ReactNode (react)` | — | `client/src/components/shared/EditableFileRow.tsx:37` | Rendered in the right-hand action area, typically a TranscriptionBadge component |
| `pendingChange` | `?: { oldFilename: string; newFilename: string }` | — | `client/src/components/shared/EditableFileRow.tsx:38` |  |
| `disabled` | `?: boolean` | — | `client/src/components/shared/EditableFileRow.tsx:39` |  |
| `formatDuration` | `(duration?: number) => string` | — | `client/src/components/shared/EditableFileRow.tsx:40` |  |
| `formatFileSize` | `(size: number) => string` | — | `client/src/components/shared/EditableFileRow.tsx:41` |  |
| `formatTimestamp` | `(timestamp: string) => string` | — | `client/src/components/shared/EditableFileRow.tsx:42` |  |

### `client/src/components/shared/EditableFileRow.EditableFileRowProps.pendingChange` — type — `client/src/components/shared/EditableFileRow.tsx:38`

| field | type | default | at |
|---|---|---|---|
| `oldFilename` | `string` | — | `client/src/components/shared/EditableFileRow.tsx:38` |
| `newFilename` | `string` | — | `client/src/components/shared/EditableFileRow.tsx:38` |

### `client/src/components/shared/ErrorMessage.ErrorMessageProps` — interface — `client/src/components/shared/ErrorMessage.tsx:1-3`

| field | type | default | at |
|---|---|---|---|
| `message` | `?: string` | — | `client/src/components/shared/ErrorMessage.tsx:2` |

### `client/src/components/shared/FileViewerModal.FileViewerModalProps` — interface — `client/src/components/shared/FileViewerModal.tsx:18-28`

| field | type | default | at |
|---|---|---|---|
| `title` | `string` | — | `client/src/components/shared/FileViewerModal.tsx:19` |
| `content` | `string \| null` | — | `client/src/components/shared/FileViewerModal.tsx:20` |
| `isLoading` | `boolean` | — | `client/src/components/shared/FileViewerModal.tsx:21` |
| `error` | `Error \| null` | — | `client/src/components/shared/FileViewerModal.tsx:22` |
| `onClose` | `() => void` | — | `client/src/components/shared/FileViewerModal.tsx:23` |
| `onCopy` | `?: () => void` | — | `client/src/components/shared/FileViewerModal.tsx:24` |
| `onOpenExternal` | `?: () => void` | — | `client/src/components/shared/FileViewerModal.tsx:25` |
| `folderKey` | `?: FolderKey → shared/types.FolderKey` | — | `client/src/components/shared/FileViewerModal.tsx:26` |
| `headerExtra` | `?: ReactNode → ReactNode (react)` | — | `client/src/components/shared/FileViewerModal.tsx:27` |

### `client/src/components/shared/InlineTitle.InlineTitleProps` — interface — `client/src/components/shared/InlineTitle.tsx:5-12`

| field | type | default | at |
|---|---|---|---|
| `value` | `string \| null \| undefined` | — | `client/src/components/shared/InlineTitle.tsx:6` |
| `placeholder` | `string` | — | `client/src/components/shared/InlineTitle.tsx:7` |
| `onSave` | `(value: string) => Promise<unknown> \| unknown` | — | `client/src/components/shared/InlineTitle.tsx:8` |
| `className` | `?: string` | — | `client/src/components/shared/InlineTitle.tsx:9` |
| `inputClassName` | `?: string` | — | `client/src/components/shared/InlineTitle.tsx:10` |
| `title` | `?: string` | — | `client/src/components/shared/InlineTitle.tsx:11` |

### `client/src/components/shared/LoadingSpinner.LoadingSpinnerProps` — interface — `client/src/components/shared/LoadingSpinner.tsx:1-3`

| field | type | default | at |
|---|---|---|---|
| `message` | `?: string` | — | `client/src/components/shared/LoadingSpinner.tsx:2` |

### `client/src/components/shared/OpenFolderButton.OpenFolderButtonProps` — interface — `client/src/components/shared/OpenFolderButton.tsx:4-8`

| field | type | default | at |
|---|---|---|---|
| `folder` | `FolderKey → shared/types.FolderKey` | — | `client/src/components/shared/OpenFolderButton.tsx:5` |
| `label` | `?: string` | — | `client/src/components/shared/OpenFolderButton.tsx:6` |
| `className` | `?: string` | — | `client/src/components/shared/OpenFolderButton.tsx:7` |

### `client/src/components/shared/PageContainer.PageContainerProps` — interface — `client/src/components/shared/PageContainer.tsx:3-5`

| field | type | default | at |
|---|---|---|---|
| `children` | `ReactNode → ReactNode (react)` | — | `client/src/components/shared/PageContainer.tsx:4` |

### `client/src/components/shared/PageHeader.PageHeaderProps` — interface — `client/src/components/shared/PageHeader.tsx:3-6`

| field | type | default | at |
|---|---|---|---|
| `title` | `string` | — | `client/src/components/shared/PageHeader.tsx:4` |
| `children` | `?: ReactNode → ReactNode (react)` | — | `client/src/components/shared/PageHeader.tsx:5` |

### `client/src/components/shared/PlayPauseButton.PlayPauseButtonProps` — interface — `client/src/components/shared/PlayPauseButton.tsx:4-7`

| field | type | default | at |
|---|---|---|---|
| `isPlaying` | `boolean` | — | `client/src/components/shared/PlayPauseButton.tsx:5` |
| `onClick` | `() => void` | — | `client/src/components/shared/PlayPauseButton.tsx:6` |

### `client/src/components/shared/PreviewPanel.PreviewChange` — interface — `client/src/components/shared/PreviewPanel.tsx:8-13`

B047: PreviewPanel — shows all pending changes before applying.

| field | type | default | at |
|---|---|---|---|
| `oldFilename` | `string` | — | `client/src/components/shared/PreviewPanel.tsx:9` |
| `newFilename` | `string` | — | `client/src/components/shared/PreviewPanel.tsx:10` |
| `transcriptCount` | `number` | — | `client/src/components/shared/PreviewPanel.tsx:11` |
| `needsReTranscription` | `boolean` | — | `client/src/components/shared/PreviewPanel.tsx:12` |

### `client/src/components/shared/PreviewPanel.PreviewPanelProps` — interface — `client/src/components/shared/PreviewPanel.tsx:15-21`

| field | type | default | at |
|---|---|---|---|
| `changes` | `PreviewChange[] → client/src/components/shared/PreviewPanel.PreviewChange` | — | `client/src/components/shared/PreviewPanel.tsx:16` |
| `splitInfo` | `?: { sourceChapter: string; newChapter: string }` | — | `client/src/components/shared/PreviewPanel.tsx:17` |
| `isApplying` | `boolean` | — | `client/src/components/shared/PreviewPanel.tsx:18` |
| `onApply` | `() => void` | — | `client/src/components/shared/PreviewPanel.tsx:19` |
| `onCancel` | `() => void` | — | `client/src/components/shared/PreviewPanel.tsx:20` |

### `client/src/components/shared/PreviewPanel.PreviewPanelProps.splitInfo` — type — `client/src/components/shared/PreviewPanel.tsx:17`

| field | type | default | at |
|---|---|---|---|
| `sourceChapter` | `string` | — | `client/src/components/shared/PreviewPanel.tsx:17` |
| `newChapter` | `string` | — | `client/src/components/shared/PreviewPanel.tsx:17` |

### `client/src/components/shared/RecordingDelete.Pending` — type-union on `kind` — `client/src/components/shared/RecordingDelete.tsx:22-30`

| variant | shape | default | at |
|---|---|---|---|
| `segment` | `{ kind: 'segment'; filename: string; chapter: string; segment: number; preview: SegmentOpPreview; }` | — | `client/src/components/shared/RecordingDelete.tsx:24` |
| `trash` | `{ kind: 'trash'; items: TrashPreviewItem[]; shared: boolean }` | — | `client/src/components/shared/RecordingDelete.tsx:30` |

### `client/src/components/shared/RecordingDelete.Pending[kind=segment]` — type — `client/src/components/shared/RecordingDelete.tsx:23-29`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'segment'` | — | `client/src/components/shared/RecordingDelete.tsx:24` |
| `filename` | `string` | — | `client/src/components/shared/RecordingDelete.tsx:25` |
| `chapter` | `string` | — | `client/src/components/shared/RecordingDelete.tsx:26` |
| `segment` | `number` | — | `client/src/components/shared/RecordingDelete.tsx:27` |
| `preview` | `SegmentOpPreview → client/src/hooks/useSegmentsApi.SegmentOpPreview` | — | `client/src/components/shared/RecordingDelete.tsx:28` |

### `client/src/components/shared/RecordingDelete.Pending[kind=trash]` — type — `client/src/components/shared/RecordingDelete.tsx:30`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'trash'` | — | `client/src/components/shared/RecordingDelete.tsx:30` |
| `items` | `TrashPreviewItem[] → client/src/hooks/useRecordingsApi.TrashPreviewItem` | — | `client/src/components/shared/RecordingDelete.tsx:30` |
| `shared` | `boolean` | — | `client/src/components/shared/RecordingDelete.tsx:30` |

### `client/src/components/shared/SegmentControls.SegmentControlsProps` — interface — `client/src/components/shared/SegmentControls.tsx:10-14`

| field | type | default | at | note |
|---|---|---|---|---|
| `recording` | `RecordingFile → shared/types.RecordingFile` | — | `client/src/components/shared/SegmentControls.tsx:11` |  |
| `chapterSegments` | `number[]` | — | `client/src/components/shared/SegmentControls.tsx:13` | Every segment number in this recording's chapter on disk (not just the ones shown), ascending. |

### `client/src/components/shared/SelectionBadge.SelectionBadgeProps` — interface — `client/src/components/shared/SelectionBadge.tsx:11-14`

SelectionBadge - Shows current selection scope

| field | type | default | at |
|---|---|---|---|
| `selectedCount` | `number` | — | `client/src/components/shared/SelectionBadge.tsx:12` |
| `totalCount` | `number` | — | `client/src/components/shared/SelectionBadge.tsx:13` |

### `client/src/components/shared/SizeToggle.SizeToggleProps` — interface — `client/src/components/shared/SizeToggle.tsx:3-8`

| field | type | default | at |
|---|---|---|---|
| `sizes` | `readonly T[]` | — | `client/src/components/shared/SizeToggle.tsx:4` |
| `value` | `T` | — | `client/src/components/shared/SizeToggle.tsx:5` |
| `onChange` | `(size: T) => void` | — | `client/src/components/shared/SizeToggle.tsx:6` |
| `labels` | `?: Partial<Record<T, string>>` | — | `client/src/components/shared/SizeToggle.tsx:7` |

### `client/src/components/shared/SlideOutDrawer.SlideOutDrawerProps` — interface — `client/src/components/shared/SlideOutDrawer.tsx:10-16`

| field | type | default | at |
|---|---|---|---|
| `isOpen` | `boolean` | — | `client/src/components/shared/SlideOutDrawer.tsx:11` |
| `title` | `string` | — | `client/src/components/shared/SlideOutDrawer.tsx:12` |
| `children` | `ReactNode → ReactNode (react)` | — | `client/src/components/shared/SlideOutDrawer.tsx:13` |
| `onClose` | `() => void` | — | `client/src/components/shared/SlideOutDrawer.tsx:14` |
| `width` | `?: string` | — | `client/src/components/shared/SlideOutDrawer.tsx:15` |

### `client/src/components/shared/SpeedControl.SpeedControlProps` — interface — `client/src/components/shared/SpeedControl.tsx:8-12`

| field | type | default | at |
|---|---|---|---|
| `value` | `number` | — | `client/src/components/shared/SpeedControl.tsx:9` |
| `onChange` | `(speed: number) => void` | — | `client/src/components/shared/SpeedControl.tsx:10` |
| `disabled` | `?: boolean` | — | `client/src/components/shared/SpeedControl.tsx:11` |

### `client/src/components/shared/SplitMarker.SplitMarkerProps` — interface — `client/src/components/shared/SplitMarker.tsx:8-12`

B047: SplitMarker — amber dashed line between files showing chapter break point.

| field | type | default | at |
|---|---|---|---|
| `newChapter` | `string` | — | `client/src/components/shared/SplitMarker.tsx:9` |
| `fileCount` | `number` | — | `client/src/components/shared/SplitMarker.tsx:10` |
| `onRemove` | `() => void` | — | `client/src/components/shared/SplitMarker.tsx:11` |

### `client/src/components/shared/StoragePanel.StoragePanelProps` — interface — `client/src/components/shared/StoragePanel.tsx:43-49`

| field | type | default | at | note |
|---|---|---|---|---|
| `projectCode` | `string` | — | `client/src/components/shared/StoragePanel.tsx:44` |  |
| `brand` | `?: string` | — | `client/src/components/shared/StoragePanel.tsx:48` | Brand is currently unused by the panel (server derives paths from config), |

### `client/src/components/shared/ToolsSidebar.ToolsSidebarProps` — interface — `client/src/components/shared/ToolsSidebar.tsx:13-16`

| field | type | default | at |
|---|---|---|---|
| `activeTool` | `ActiveTool → client/src/components/ManagePanel.ActiveTool` | — | `client/src/components/shared/ToolsSidebar.tsx:14` |
| `onToolClick` | `(tool: ActiveTool) => void → client/src/components/ManagePanel.ActiveTool` | — | `client/src/components/shared/ToolsSidebar.tsx:15` |

### `client/src/components/shared/ToolsSidebar.ToolButtonProps` — interface — `client/src/components/shared/ToolsSidebar.tsx:81-87`

| field | type | default | at |
|---|---|---|---|
| `label` | `string` | — | `client/src/components/shared/ToolsSidebar.tsx:82` |
| `disabled` | `?: boolean` | — | `client/src/components/shared/ToolsSidebar.tsx:83` |
| `active` | `boolean` | — | `client/src/components/shared/ToolsSidebar.tsx:84` |
| `onClick` | `() => void` | — | `client/src/components/shared/ToolsSidebar.tsx:85` |
| `tooltip` | `string` | — | `client/src/components/shared/ToolsSidebar.tsx:86` |

### `client/src/components/shared/UndoToast.UndoToastProps` — interface — `client/src/components/shared/UndoToast.tsx:10-15`

| field | type | default | at |
|---|---|---|---|
| `message` | `string` | — | `client/src/components/shared/UndoToast.tsx:11` |
| `onUndo` | `() => void` | — | `client/src/components/shared/UndoToast.tsx:12` |
| `durationMs` | `?: number` | — | `client/src/components/shared/UndoToast.tsx:13` |
| `onExpire` | `() => void` | — | `client/src/components/shared/UndoToast.tsx:14` |

### `client/src/components/shared/VideoControlsBar.VideoControlsBarProps` — interface — `client/src/components/shared/VideoControlsBar.tsx:17-53`

| field | type | default | at |
|---|---|---|---|
| `isPlaying` | `boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:19` |
| `onPlayPause` | `() => void` | — | `client/src/components/shared/VideoControlsBar.tsx:20` |
| `playbackSpeed` | `number` | — | `client/src/components/shared/VideoControlsBar.tsx:21` |
| `onSpeedChange` | `(speed: number) => void` | — | `client/src/components/shared/VideoControlsBar.tsx:22` |
| `videoSize` | `VideoSize → client/src/components/shared/VideoControlsBar.VideoSize` | — | `client/src/components/shared/VideoControlsBar.tsx:25` |
| `onSizeChange` | `(size: VideoSize) => void → client/src/components/shared/VideoControlsBar.VideoSize` | — | `client/src/components/shared/VideoControlsBar.tsx:26` |
| `autoplay` | `boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:29` |
| `onToggleAutoplay` | `() => void` | — | `client/src/components/shared/VideoControlsBar.tsx:30` |
| `autoNext` | `boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:31` |
| `onToggleAutoNext` | `() => void` | — | `client/src/components/shared/VideoControlsBar.tsx:32` |
| `onPrevious` | `?: () => void` | — | `client/src/components/shared/VideoControlsBar.tsx:35` |
| `onNext` | `?: () => void` | — | `client/src/components/shared/VideoControlsBar.tsx:36` |
| `prevDisabled` | `?: boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:37` |
| `nextDisabled` | `?: boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:38` |
| `infoSlot` | `?: React.ReactNode → React (@types/react), ReactNode (@types/react)` | — | `client/src/components/shared/VideoControlsBar.tsx:41` |
| `onPark` | `?: () => void` | — | `client/src/components/shared/VideoControlsBar.tsx:44` |
| `isParkActive` | `?: boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:45` |
| `onShowSafe` | `?: () => void` | — | `client/src/components/shared/VideoControlsBar.tsx:48` |
| `showSafe` | `?: boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:49` |
| `onShowParked` | `?: () => void` | — | `client/src/components/shared/VideoControlsBar.tsx:50` |
| `showParked` | `?: boolean` | — | `client/src/components/shared/VideoControlsBar.tsx:51` |

### `client/src/components/shared/VideoPlayerModal.VideoPlayerModalProps` — interface — `client/src/components/shared/VideoPlayerModal.tsx:23-45`

| field | type | default | at | note |
|---|---|---|---|---|
| `title` | `string` | — | `client/src/components/shared/VideoPlayerModal.tsx:24` |  |
| `videoUrl` | `string` | — | `client/src/components/shared/VideoPlayerModal.tsx:25` |  |
| `onClose` | `() => void` | — | `client/src/components/shared/VideoPlayerModal.tsx:26` |  |
| `duration` | `?: number \| null` | — | `client/src/components/shared/VideoPlayerModal.tsx:27` |  |
| `size` | `?: number \| null` | — | `client/src/components/shared/VideoPlayerModal.tsx:28` |  |
| `projectCode` | `?: string` | — | `client/src/components/shared/VideoPlayerModal.tsx:30` | Optional: project code for transcript lookup |
| `recordingName` | `?: string \| null` | — | `client/src/components/shared/VideoPlayerModal.tsx:32` | Optional: recording filename to derive segment name for transcript |
| `showTranscript` | `?: boolean` | — | `client/src/components/shared/VideoPlayerModal.tsx:34` | Optional: show transcript sync panel (default false) |
| `srtUrl` | `?: string \| null` | — | `client/src/components/shared/VideoPlayerModal.tsx:36` | Optional: direct URL to an SRT file — bypasses segment API lookup |
| `onPrevious` | `?: () => void` | — | `client/src/components/shared/VideoPlayerModal.tsx:38` | B069: Navigate to previous item |
| `onNext` | `?: () => void` | — | `client/src/components/shared/VideoPlayerModal.tsx:40` | B069: Navigate to next item |
| `position` | `?: { current: number; total: number }` | — | `client/src/components/shared/VideoPlayerModal.tsx:42` | B069: Current position in the list |
| `dictionaryProps` | `?: DictionaryQuickAddProps → client/src/components/shared/DictionaryQuickAdd.DictionaryQuickAddProps` | — | `client/src/components/shared/VideoPlayerModal.tsx:44` | B070: When provided, renders DictionaryQuickAdd in the controls bar after speed buttons |

### `client/src/components/shared/VideoPlayerModal.VideoPlayerModalProps.position` — type — `client/src/components/shared/VideoPlayerModal.tsx:42`

| field | type | default | at |
|---|---|---|---|
| `current` | `number` | — | `client/src/components/shared/VideoPlayerModal.tsx:42` |
| `total` | `number` | — | `client/src/components/shared/VideoPlayerModal.tsx:42` |

### `client/src/components/shared/storage/StorageActions.StorageActionsProps` — interface — `client/src/components/shared/storage/StorageActions.tsx:19-33`

| field | type | default | at | note |
|---|---|---|---|---|
| `state` | `StorageState → shared/types.StorageState` | — | `client/src/components/shared/storage/StorageActions.tsx:20` |  |
| `heavyBytes` | `number` | — | `client/src/components/shared/storage/StorageActions.tsx:21` |  |
| `heldBytes` | `number` | — | `client/src/components/shared/storage/StorageActions.tsx:22` |  |
| `localBytes` | `number` | — | `client/src/components/shared/storage/StorageActions.tsx:23` |  |
| `ssdMounted` | `boolean` | — | `client/src/components/shared/storage/StorageActions.tsx:24` |  |
| `degraded` | `boolean` | — | `client/src/components/shared/storage/StorageActions.tsx:25` |  |
| `degradedReason` | `?: string` | — | `client/src/components/shared/storage/StorageActions.tsx:26` |  |
| `pendingAction` | `null \| 'hold' \| 'restore' \| 'archive' \| 'held-archive'` | — | `client/src/components/shared/storage/StorageActions.tsx:27` |  |
| `onHold` | `() => void` | — | `client/src/components/shared/storage/StorageActions.tsx:28` |  |
| `onRestore` | `() => void` | — | `client/src/components/shared/storage/StorageActions.tsx:29` |  |
| `onArchive` | `() => void` | — | `client/src/components/shared/storage/StorageActions.tsx:30` |  |
| `onHeldArchive` | `() => void` | — | `client/src/components/shared/storage/StorageActions.tsx:32` | Held → Archive chain: restore first, then archive on success. |

### `client/src/components/shared/storage/StorageActivityFeed.StorageActivityFeedProps` — interface — `client/src/components/shared/storage/StorageActivityFeed.tsx:14-17`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `string` | — | `client/src/components/shared/storage/StorageActivityFeed.tsx:15` |
| `limit` | `?: number` | — | `client/src/components/shared/storage/StorageActivityFeed.tsx:16` |

### `client/src/components/shared/storage/StorageStateHeader.Props` — interface — `client/src/components/shared/storage/StorageStateHeader.tsx:5-7`

| field | type | default | at |
|---|---|---|---|
| `state` | `StorageState → shared/types.StorageState` | — | `client/src/components/shared/storage/StorageStateHeader.tsx:6` |

### `client/src/components/shared/storage/StorageTree.Props` — interface — `client/src/components/shared/storage/StorageTree.tsx:14-17`

| field | type | default | at |
|---|---|---|---|
| `nodes` | `StorageTreeNode[] → shared/types.StorageTreeNode` | — | `client/src/components/shared/storage/StorageTree.tsx:15` |
| `state` | `StorageState → shared/types.StorageState` | — | `client/src/components/shared/storage/StorageTree.tsx:16` |

### `client/src/hooks/useAssetApi.ClipboardAssignRequest` — interface — `client/src/hooks/useAssetApi.ts:182-189`

| field | type | default | at |
|---|---|---|---|
| `imageData` | `string` | — | `client/src/hooks/useAssetApi.ts:183` |
| `chapter` | `string` | — | `client/src/hooks/useAssetApi.ts:184` |
| `sequence` | `string` | — | `client/src/hooks/useAssetApi.ts:185` |
| `imageOrder` | `string` | — | `client/src/hooks/useAssetApi.ts:186` |
| `variant` | `string \| null` | — | `client/src/hooks/useAssetApi.ts:187` |
| `label` | `string` | — | `client/src/hooks/useAssetApi.ts:188` |

### `client/src/hooks/useBestTake.BestTakeResult` — interface — `client/src/hooks/useBestTake.ts:5-8`

| field | type | default | at |
|---|---|---|---|
| `bestTakePath` | `string \| null` | — | `client/src/hooks/useBestTake.ts:6` |
| `goodTakePath` | `string \| null` | — | `client/src/hooks/useBestTake.ts:7` |

### `client/src/hooks/useBrandsApi.BrandInfo` — interface — `client/src/hooks/useBrandsApi.ts:5-13`

| field | type | default | at |
|---|---|---|---|
| `key` | `string` | — | `client/src/hooks/useBrandsApi.ts:6` |
| `name` | `string` | — | `client/src/hooks/useBrandsApi.ts:7` |
| `root` | `string` | — | `client/src/hooks/useBrandsApi.ts:8` |
| `publishedPath` | `string \| null` | — | `client/src/hooks/useBrandsApi.ts:9` |
| `holdingPath` | `string \| null` | — | `client/src/hooks/useBrandsApi.ts:10` |
| `source` | `'brands.json' \| 'disk'` | — | `client/src/hooks/useBrandsApi.ts:11` |
| `active` | `boolean` | — | `client/src/hooks/useBrandsApi.ts:12` |

### `client/src/hooks/useBrollApi.BrollFile` — interface — `client/src/hooks/useBrollApi.ts:6-10`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `client/src/hooks/useBrollApi.ts:7` |
| `size` | `number` | — | `client/src/hooks/useBrollApi.ts:8` |
| `timestamp` | `string` | — | `client/src/hooks/useBrollApi.ts:9` |

### `client/src/hooks/useBrollApi.BrollRegisterRequest` — interface — `client/src/hooks/useBrollApi.ts:35-39`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `client/src/hooks/useBrollApi.ts:36` |
| `name` | `?: string` | — | `client/src/hooks/useBrollApi.ts:37` |
| `tags` | `string[]` | — | `client/src/hooks/useBrollApi.ts:38` |

### `client/src/hooks/useBrollApi.BrollRegisterResponse` — interface — `client/src/hooks/useBrollApi.ts:40-47`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `client/src/hooks/useBrollApi.ts:41` |
| `created` | `boolean` | — | `client/src/hooks/useBrollApi.ts:42` |
| `placed` | `string \| null` | — | `client/src/hooks/useBrollApi.ts:43` |
| `assetFile` | `string \| null` | — | `client/src/hooks/useBrollApi.ts:44` |
| `warnings` | `string[]` | — | `client/src/hooks/useBrollApi.ts:45` |
| `originalTrashedTo` | `string \| null` | — | `client/src/hooks/useBrollApi.ts:46` |

### `client/src/hooks/useConfigApi.WatcherInfo` — interface — `client/src/hooks/useConfigApi.ts:52-56`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `client/src/hooks/useConfigApi.ts:53` |
| `pattern` | `string \| string[]` | — | `client/src/hooks/useConfigApi.ts:54` |
| `status` | `'active' \| 'error'` | — | `client/src/hooks/useConfigApi.ts:55` |

### `client/src/hooks/useConfigApi.BrandConfigAffiliate` — interface — `client/src/hooks/useConfigApi.ts:66-70`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `client/src/hooks/useConfigApi.ts:67` |
| `url` | `string` | — | `client/src/hooks/useConfigApi.ts:68` |
| `active` | `boolean` | — | `client/src/hooks/useConfigApi.ts:69` |

### `client/src/hooks/useConfigApi.BrandConfigRaw` — interface — `client/src/hooks/useConfigApi.ts:71-79`

| field | type | default | at |
|---|---|---|---|
| `brand` | `{ name: string; realName: string; profession: string; tagline: string }` | — | `client/src/hooks/useConfigApi.ts:72` |
| `socialLinks` | `{ website: string; twitter: string; youtubeMain: string; youtubeAITLDR: string; skool: string }` | — | `client/src/hooks/useConfigApi.ts:73` |
| `ctas` | `{ primaryCta: { label: string; url: string }; foldCta: { label: string; url: string } }` | — | `client/src/hooks/useConfigApi.ts:74` |
| `affiliates` | `BrandConfigAffiliate[] → client/src/hooks/useConfigApi.BrandConfigAffiliate` | — | `client/src/hooks/useConfigApi.ts:75` |
| `descriptionTemplate` | `{ legalDisclosure: string; endNote: string }` | — | `client/src/hooks/useConfigApi.ts:76` |
| `playlists` | `?: Record<string, string>` | — | `client/src/hooks/useConfigApi.ts:77` |
| `_meta` | `?: Record<string, string>` | — | `client/src/hooks/useConfigApi.ts:78` |

### `client/src/hooks/useConfigApi.BrandConfigRaw.brand` — type — `client/src/hooks/useConfigApi.ts:72`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `client/src/hooks/useConfigApi.ts:72` |
| `realName` | `string` | — | `client/src/hooks/useConfigApi.ts:72` |
| `profession` | `string` | — | `client/src/hooks/useConfigApi.ts:72` |
| `tagline` | `string` | — | `client/src/hooks/useConfigApi.ts:72` |

### `client/src/hooks/useConfigApi.BrandConfigRaw.socialLinks` — type — `client/src/hooks/useConfigApi.ts:73`

| field | type | default | at |
|---|---|---|---|
| `website` | `string` | — | `client/src/hooks/useConfigApi.ts:73` |
| `twitter` | `string` | — | `client/src/hooks/useConfigApi.ts:73` |
| `youtubeMain` | `string` | — | `client/src/hooks/useConfigApi.ts:73` |
| `youtubeAITLDR` | `string` | — | `client/src/hooks/useConfigApi.ts:73` |
| `skool` | `string` | — | `client/src/hooks/useConfigApi.ts:73` |

### `client/src/hooks/useConfigApi.BrandConfigRaw.ctas` — type — `client/src/hooks/useConfigApi.ts:74`

| field | type | default | at |
|---|---|---|---|
| `primaryCta` | `{ label: string; url: string }` | — | `client/src/hooks/useConfigApi.ts:74` |
| `foldCta` | `{ label: string; url: string }` | — | `client/src/hooks/useConfigApi.ts:74` |

### `client/src/hooks/useConfigApi.BrandConfigRaw.ctas.foldCta` — type — `client/src/hooks/useConfigApi.ts:74`

| field | type | default | at |
|---|---|---|---|
| `label` | `string` | — | `client/src/hooks/useConfigApi.ts:74` |
| `url` | `string` | — | `client/src/hooks/useConfigApi.ts:74` |

### `client/src/hooks/useConfigApi.BrandConfigRaw.ctas.primaryCta` — type — `client/src/hooks/useConfigApi.ts:74`

| field | type | default | at |
|---|---|---|---|
| `label` | `string` | — | `client/src/hooks/useConfigApi.ts:74` |
| `url` | `string` | — | `client/src/hooks/useConfigApi.ts:74` |

### `client/src/hooks/useConfigApi.BrandConfigRaw.descriptionTemplate` — type — `client/src/hooks/useConfigApi.ts:76`

| field | type | default | at |
|---|---|---|---|
| `legalDisclosure` | `string` | — | `client/src/hooks/useConfigApi.ts:76` |
| `endNote` | `string` | — | `client/src/hooks/useConfigApi.ts:76` |

### `client/src/hooks/useEditApi.PrepData` — interface — `client/src/hooks/useEditApi.ts:16-34`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `client/src/hooks/useEditApi.ts:17` |
| `error` | `?: string` | — | `client/src/hooks/useEditApi.ts:18` |
| `project` | `{ code: string; name: string; fullCode: string; }` | — | `client/src/hooks/useEditApi.ts:19` |
| `glingFilename` | `string` | — | `client/src/hooks/useEditApi.ts:24` |
| `glingDictionary` | `string[]` | — | `client/src/hooks/useEditApi.ts:25` |
| `globalDictionary` | `string[]` | — | `client/src/hooks/useEditApi.ts:26` |
| `projectDictionary` | `string[]` | — | `client/src/hooks/useEditApi.ts:27` |
| `recordings` | `{ name: string; size: number }[]` | — | `client/src/hooks/useEditApi.ts:28` |
| `recordingsTotal` | `number` | — | `client/src/hooks/useEditApi.ts:29` |
| `editFolders` | `{ allExist: boolean; folders: { name: string; exists: boolean }[]; }` | — | `client/src/hooks/useEditApi.ts:30` |

### `client/src/hooks/useEditApi.PrepData.project` — type — `client/src/hooks/useEditApi.ts:19-23`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `client/src/hooks/useEditApi.ts:20` |
| `name` | `string` | — | `client/src/hooks/useEditApi.ts:21` |
| `fullCode` | `string` | — | `client/src/hooks/useEditApi.ts:22` |

### `client/src/hooks/useEditApi.PrepData.editFolders` — type — `client/src/hooks/useEditApi.ts:30-33`

| field | type | default | at |
|---|---|---|---|
| `allExist` | `boolean` | — | `client/src/hooks/useEditApi.ts:31` |
| `folders` | `{ name: string; exists: boolean }[]` | — | `client/src/hooks/useEditApi.ts:32` |

### `client/src/hooks/useMicAnalyser.MicMetrics` — interface — `client/src/hooks/useMicAnalyser.ts:63-73`

| field | type | default | at |
|---|---|---|---|
| `shortTermLufs` | `number` | — | `client/src/hooks/useMicAnalyser.ts:64` |
| `samplePeakDbfs` | `number` | — | `client/src/hooks/useMicAnalyser.ts:65` |
| `samplePeakLinear` | `number` | — | `client/src/hooks/useMicAnalyser.ts:66` |
| `clipCount` | `number` | — | `client/src/hooks/useMicAnalyser.ts:67` |
| `nearClipCount` | `number` | — | `client/src/hooks/useMicAnalyser.ts:68` |
| `windowFull` | `boolean` | — | `client/src/hooks/useMicAnalyser.ts:69` |
| `windowFillRatio` | `number` | — | `client/src/hooks/useMicAnalyser.ts:70` |
| `channelCount` | `number` | — | `client/src/hooks/useMicAnalyser.ts:71` |
| `sampleRate` | `number` | — | `client/src/hooks/useMicAnalyser.ts:72` |

### `client/src/hooks/useMicAnalyser.ConstraintReport` — interface — `client/src/hooks/useMicAnalyser.ts:75-84`

| field | type | default | at | note |
|---|---|---|---|---|
| `asked` | `Record<string, unknown>` | — | `client/src/hooks/useMicAnalyser.ts:77` | What we demanded. `exact` means Chrome throws rather than silently ignoring. |
| `got` | `MediaTrackSettings` | — | `client/src/hooks/useMicAnalyser.ts:79` | What the track actually reports — Chrome's view of Chrome's own chain. |
| `capable` | `MediaTrackCapabilities \| null` | — | `client/src/hooks/useMicAnalyser.ts:81` | What the device says it can do. |
| `supported` | `MediaTrackSupportedConstraints` | — | `client/src/hooks/useMicAnalyser.ts:83` | What this browser build understands as a constraint at all. |

### `client/src/hooks/useMicAnalyser.DeviceChoice` — interface — `client/src/hooks/useMicAnalyser.ts:86-89`

| field | type | default | at |
|---|---|---|---|
| `deviceId` | `string` | — | `client/src/hooks/useMicAnalyser.ts:87` |
| `label` | `string` | — | `client/src/hooks/useMicAnalyser.ts:88` |

### `client/src/hooks/useMicAnalyser.MicError` — interface — `client/src/hooks/useMicAnalyser.ts:91-96`

| field | type | default | at | note |
|---|---|---|---|---|
| `title` | `string` | — | `client/src/hooks/useMicAnalyser.ts:92` |  |
| `detail` | `string` | — | `client/src/hooks/useMicAnalyser.ts:93` |  |
| `devicesSeen` | `?: DeviceChoice[] → client/src/hooks/useMicAnalyser.DeviceChoice` | — | `client/src/hooks/useMicAnalyser.ts:95` | Devices seen, so a failure to find the mic is diagnosable rather than mysterious. |

### `client/src/hooks/useMicAnalyser.ProbeResult` — interface — `client/src/hooks/useMicAnalyser.ts:101-110`

| field | type | default | at | note |
|---|---|---|---|---|
| `verdict` | `ProbeVerdict → client/src/hooks/useMicAnalyser.ProbeVerdict` | — | `client/src/hooks/useMicAnalyser.ts:102` |  |
| `findings` | `string[]` | — | `client/src/hooks/useMicAnalyser.ts:104` | Plain-language findings; always populated, including for `inconclusive`. |
| `capturedLevelDbfs` | `number` | — | `client/src/hooks/useMicAnalyser.ts:105` |  |
| `levelDriftDb` | `number` | — | `client/src/hooks/useMicAnalyser.ts:106` |  |
| `deepestNotchDb` | `number` | — | `client/src/hooks/useMicAnalyser.ts:107` |  |
| `spectrum` | `number[]` | — | `client/src/hooks/useMicAnalyser.ts:108` |  |
| `binHz` | `number` | — | `client/src/hooks/useMicAnalyser.ts:109` |  |

### `client/src/hooks/useOpenFolder.OpenFolderOptions` — interface — `client/src/hooks/useOpenFolder.ts:9-12`

| field | type | default | at |
|---|---|---|---|
| `folder` | `FolderKey → shared/types.FolderKey` | — | `client/src/hooks/useOpenFolder.ts:10` |
| `projectCode` | `?: string` | — | `client/src/hooks/useOpenFolder.ts:11` |

### `client/src/hooks/usePoemWuiApi.AwbJsonInfo` — interface — `client/src/hooks/usePoemWuiApi.ts:6-12`

| field | type | default | at |
|---|---|---|---|
| `exists` | `boolean` | — | `client/src/hooks/usePoemWuiApi.ts:7` |
| `savedAt` | `string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:8` |
| `currentStepId` | `string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:9` |
| `sizeKb` | `number \| null` | — | `client/src/hooks/usePoemWuiApi.ts:10` |
| `fullPath` | `string` | — | `client/src/hooks/usePoemWuiApi.ts:11` |

### `client/src/hooks/usePoemWuiApi.FliHubChapter` — interface — `client/src/hooks/usePoemWuiApi.ts:14-18`

| field | type | default | at |
|---|---|---|---|
| `folderNumber` | `string` | — | `client/src/hooks/usePoemWuiApi.ts:15` |
| `chapterName` | `string` | — | `client/src/hooks/usePoemWuiApi.ts:16` |
| `firstWords` | `string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:17` |

### `client/src/hooks/usePoemWuiApi.PoemWuiStatus` — interface — `client/src/hooks/usePoemWuiApi.ts:20-34`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `client/src/hooks/usePoemWuiApi.ts:21` |
| `error` | `?: string` | — | `client/src/hooks/usePoemWuiApi.ts:22` |
| `projectFolder` | `?: string` | — | `client/src/hooks/usePoemWuiApi.ts:23` |
| `transcriptFound` | `boolean` | — | `client/src/hooks/usePoemWuiApi.ts:24` |
| `srtFile` | `string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:25` |
| `srtFiles` | `?: string[]` | — | `client/src/hooks/usePoemWuiApi.ts:26` |
| `transcript` | `string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:27` |
| `srtRaw` | `?: string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:28` |
| `brandConfigFound` | `?: boolean` | — | `client/src/hooks/usePoemWuiApi.ts:29` |
| `brandConfigPath` | `?: string \| null` | — | `client/src/hooks/usePoemWuiApi.ts:30` |
| `brandConfig` | `?: unknown` | — | `client/src/hooks/usePoemWuiApi.ts:31` |
| `fliHubChapters` | `?: FliHubChapter[] → client/src/hooks/usePoemWuiApi.FliHubChapter` | — | `client/src/hooks/usePoemWuiApi.ts:32` |
| `awbJson` | `?: AwbJsonInfo → client/src/hooks/usePoemWuiApi.AwbJsonInfo` | — | `client/src/hooks/usePoemWuiApi.ts:33` |

### `client/src/hooks/usePoemWuiApi.SendResult` — interface — `client/src/hooks/usePoemWuiApi.ts:36-39`

| field | type | default | at |
|---|---|---|---|
| `ok` | `boolean` | — | `client/src/hooks/usePoemWuiApi.ts:37` |
| `error` | `?: string` | — | `client/src/hooks/usePoemWuiApi.ts:38` |

### `client/src/hooks/usePolledQuery.Options` — type — `client/src/hooks/usePolledQuery.ts:18-23`

*extends* `Omit<UseQueryOptions<T, Error, T, QueryKey>, 'queryFn' | 'refetchInterval'>`

| field | type | default | at | note |
|---|---|---|---|---|
| `queryFn` | `(init: RequestInit) => Promise<T>` | — | `client/src/hooks/usePolledQuery.ts:20` | Pass `init` to the `fetch`: on a timer tick it carries the timer's name. |
| `pollMs` | `number \| ((data: T \| undefined) => number \| false)` | — | `client/src/hooks/usePolledQuery.ts:22` | Milliseconds between ticks; a function may stop them (`false`) based on the latest data. |

### `client/src/hooks/useProjectsApi.NextCodeResponse` — interface — `client/src/hooks/useProjectsApi.ts:286-293`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `client/src/hooks/useProjectsApi.ts:287` |
| `state` | `'ok' \| 'empty' \| 'unreadable' \| 'exhausted'` | — | `client/src/hooks/useProjectsApi.ts:288` |
| `next` | `string \| null` | — | `client/src/hooks/useProjectsApi.ts:289` |
| `highest` | `string \| null` | — | `client/src/hooks/useProjectsApi.ts:290` |
| `root` | `string` | — | `client/src/hooks/useProjectsApi.ts:291` |
| `reason` | `?: string` | — | `client/src/hooks/useProjectsApi.ts:292` |

### `client/src/hooks/useRecordingsApi.TrashArtifact` — interface — `client/src/hooks/useRecordingsApi.ts:68-74`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'recording' \| 'transcript'` | — | `client/src/hooks/useRecordingsApi.ts:69` |
| `label` | `string` | — | `client/src/hooks/useRecordingsApi.ts:70` |
| `path` | `string` | — | `client/src/hooks/useRecordingsApi.ts:71` |
| `filename` | `string` | — | `client/src/hooks/useRecordingsApi.ts:72` |
| `size` | `number` | — | `client/src/hooks/useRecordingsApi.ts:73` |

### `client/src/hooks/useRecordingsApi.TrashPreviewItem` — interface — `client/src/hooks/useRecordingsApi.ts:76-80`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `client/src/hooks/useRecordingsApi.ts:77` |
| `artifacts` | `TrashArtifact[] → client/src/hooks/useRecordingsApi.TrashArtifact` | — | `client/src/hooks/useRecordingsApi.ts:78` |
| `totalBytes` | `number` | — | `client/src/hooks/useRecordingsApi.ts:79` |

### `client/src/hooks/useRecordingsApi.TrashRecordingsResponse` — interface — `client/src/hooks/useRecordingsApi.ts:82-92`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `client/src/hooks/useRecordingsApi.ts:83` |
| `dryRun` | `?: boolean` | — | `client/src/hooks/useRecordingsApi.ts:84` |
| `items` | `?: TrashPreviewItem[] → client/src/hooks/useRecordingsApi.TrashPreviewItem` | — | `client/src/hooks/useRecordingsApi.ts:85` |
| `trashed` | `?: string[]` | — | `client/src/hooks/useRecordingsApi.ts:86` |
| `count` | `?: number` | — | `client/src/hooks/useRecordingsApi.ts:87` |
| `artifactCount` | `?: number` | — | `client/src/hooks/useRecordingsApi.ts:88` |
| `totalBytes` | `?: number` | — | `client/src/hooks/useRecordingsApi.ts:89` |
| `errors` | `?: string[]` | — | `client/src/hooks/useRecordingsApi.ts:90` |
| `error` | `?: string` | — | `client/src/hooks/useRecordingsApi.ts:91` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest` — type-union on `mode` — `client/src/hooks/useSegmentsApi.ts:6-25`

| variant | shape | default | at |
|---|---|---|---|
| `replace` | `{ mode: 'replace'; chapter: string; segment: number; source: string; name?: string; tags?: string[]; }` | — | `client/src/hooks/useSegmentsApi.ts:8` |
| `insert` | `{ mode: 'insert'; chapter: string; before: number; source: string; name: string; tags?: string[]; }` | — | `client/src/hooks/useSegmentsApi.ts:16` |
| `reorder` | `{ mode: 'reorder'; chapter: string; segment: number; direction: 'up' \| 'down' }` | — | `client/src/hooks/useSegmentsApi.ts:23` |
| `delete` | `{ mode: 'delete'; chapter: string; segment: number }` | — | `client/src/hooks/useSegmentsApi.ts:24` |
| `send` | `{ mode: 'send'; chapter: string; sources: string[]; name: string; tags?: string[] }` | — | `client/src/hooks/useSegmentsApi.ts:25` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest[mode=replace]` — type — `client/src/hooks/useSegmentsApi.ts:7-14`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'replace'` | — | `client/src/hooks/useSegmentsApi.ts:8` |
| `chapter` | `string` | — | `client/src/hooks/useSegmentsApi.ts:9` |
| `segment` | `number` | — | `client/src/hooks/useSegmentsApi.ts:10` |
| `source` | `string` | — | `client/src/hooks/useSegmentsApi.ts:11` |
| `name` | `?: string` | — | `client/src/hooks/useSegmentsApi.ts:12` |
| `tags` | `?: string[]` | — | `client/src/hooks/useSegmentsApi.ts:13` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest[mode=insert]` — type — `client/src/hooks/useSegmentsApi.ts:15-22`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'insert'` | — | `client/src/hooks/useSegmentsApi.ts:16` |
| `chapter` | `string` | — | `client/src/hooks/useSegmentsApi.ts:17` |
| `before` | `number` | — | `client/src/hooks/useSegmentsApi.ts:18` |
| `source` | `string` | — | `client/src/hooks/useSegmentsApi.ts:19` |
| `name` | `string` | — | `client/src/hooks/useSegmentsApi.ts:20` |
| `tags` | `?: string[]` | — | `client/src/hooks/useSegmentsApi.ts:21` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest[mode=reorder]` — type — `client/src/hooks/useSegmentsApi.ts:23`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'reorder'` | — | `client/src/hooks/useSegmentsApi.ts:23` |
| `chapter` | `string` | — | `client/src/hooks/useSegmentsApi.ts:23` |
| `segment` | `number` | — | `client/src/hooks/useSegmentsApi.ts:23` |
| `direction` | `'up' \| 'down'` | — | `client/src/hooks/useSegmentsApi.ts:23` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest[mode=delete]` — type — `client/src/hooks/useSegmentsApi.ts:24`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'delete'` | — | `client/src/hooks/useSegmentsApi.ts:24` |
| `chapter` | `string` | — | `client/src/hooks/useSegmentsApi.ts:24` |
| `segment` | `number` | — | `client/src/hooks/useSegmentsApi.ts:24` |

### `client/src/hooks/useSegmentsApi.SegmentOpRequest[mode=send]` — type — `client/src/hooks/useSegmentsApi.ts:25`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'send'` | — | `client/src/hooks/useSegmentsApi.ts:25` |
| `chapter` | `string` | — | `client/src/hooks/useSegmentsApi.ts:25` |
| `sources` | `string[]` | — | `client/src/hooks/useSegmentsApi.ts:25` |
| `name` | `string` | — | `client/src/hooks/useSegmentsApi.ts:25` |
| `tags` | `?: string[]` | — | `client/src/hooks/useSegmentsApi.ts:25` |

### `client/src/hooks/useSegmentsApi.SegmentOpResult` — interface — `client/src/hooks/useSegmentsApi.ts:27-37`

| field | type | default | at | note |
|---|---|---|---|---|
| `success` | `boolean` | — | `client/src/hooks/useSegmentsApi.ts:28` |  |
| `refused` | `?: boolean` | — | `client/src/hooks/useSegmentsApi.ts:30` | True when the server declined the whole operation; nothing on disk changed. |
| `reason` | `?: string` | — | `client/src/hooks/useSegmentsApi.ts:32` | Plain words: why it was refused or what failed. |
| `blockers` | `?: Array<{ kind: string; file?: string; detail: string }>` | — | `client/src/hooks/useSegmentsApi.ts:33` |  |
| `op` | `?: { id: string; summary: string; promoted: string[] }` | — | `client/src/hooks/useSegmentsApi.ts:34` |  |
| `preview` | `?: SegmentOpPreview → client/src/hooks/useSegmentsApi.SegmentOpPreview` | — | `client/src/hooks/useSegmentsApi.ts:36` | /preview only: what the op would do. Nothing on disk has changed. |

### `client/src/hooks/useSegmentsApi.SegmentOpResult.op` — type — `client/src/hooks/useSegmentsApi.ts:34`

| field | type | default | at |
|---|---|---|---|
| `id` | `string` | — | `client/src/hooks/useSegmentsApi.ts:34` |
| `summary` | `string` | — | `client/src/hooks/useSegmentsApi.ts:34` |
| `promoted` | `string[]` | — | `client/src/hooks/useSegmentsApi.ts:34` |

### `client/src/hooks/useSegmentsApi.SegmentOpPreview` — interface — `client/src/hooks/useSegmentsApi.ts:39-46`

| field | type | default | at | note |
|---|---|---|---|---|
| `summary` | `string` | — | `client/src/hooks/useSegmentsApi.ts:40` |  |
| `trashed` | `string[]` | — | `client/src/hooks/useSegmentsApi.ts:42` | Files that would go to `-trash/`, relative to the project. |
| `renamed` | `Array<{ from: string; to: string }>` | — | `client/src/hooks/useSegmentsApi.ts:44` | Recording renames (old filename → new filename). |
| `promoted` | `string[]` | — | `client/src/hooks/useSegmentsApi.ts:45` |  |

### `client/src/hooks/useShiftHover.ImagePreview` — interface — `client/src/hooks/useShiftHover.ts:3-9`

| field | type | default | at |
|---|---|---|---|
| `type` | `'image'` | — | `client/src/hooks/useShiftHover.ts:4` |
| `url` | `string` | — | `client/src/hooks/useShiftHover.ts:5` |
| `filename` | `string` | — | `client/src/hooks/useShiftHover.ts:6` |
| `size` | `number` | — | `client/src/hooks/useShiftHover.ts:7` |
| `timestamp` | `string` | — | `client/src/hooks/useShiftHover.ts:8` |

### `client/src/hooks/useShiftHover.TextPreview` — interface — `client/src/hooks/useShiftHover.ts:11-15`

| field | type | default | at |
|---|---|---|---|
| `type` | `'text'` | — | `client/src/hooks/useShiftHover.ts:12` |
| `content` | `string` | — | `client/src/hooks/useShiftHover.ts:13` |
| `filename` | `string` | — | `client/src/hooks/useShiftHover.ts:14` |

### `client/src/hooks/useShiftHover.PreviewContent` — type-union on `type` — `client/src/hooks/useShiftHover.ts:17`

| variant | shape | default | at |
|---|---|---|---|
| `image` | `ImagePreview` | — | `client/src/hooks/useShiftHover.ts:4` |
| `text` | `TextPreview` | — | `client/src/hooks/useShiftHover.ts:12` |

### `client/src/hooks/useShiftHover.PreviewState` — interface — `client/src/hooks/useShiftHover.ts:19-22`

| field | type | default | at |
|---|---|---|---|
| `content` | `PreviewContent → client/src/hooks/useShiftHover.PreviewContent` | — | `client/src/hooks/useShiftHover.ts:20` |
| `position` | `{ x: number; y: number }` | — | `client/src/hooks/useShiftHover.ts:21` |

### `client/src/hooks/useShiftHover.PreviewState.position` — type — `client/src/hooks/useShiftHover.ts:21`

| field | type | default | at |
|---|---|---|---|
| `x` | `number` | — | `client/src/hooks/useShiftHover.ts:21` |
| `y` | `number` | — | `client/src/hooks/useShiftHover.ts:21` |

### `client/src/hooks/useShiftHover.UseShiftHoverReturn` — interface — `client/src/hooks/useShiftHover.ts:32-40`

| field | type | default | at |
|---|---|---|---|
| `shiftHeld` | `boolean` | — | `client/src/hooks/useShiftHover.ts:33` |
| `preview` | `PreviewState → client/src/hooks/useShiftHover.PreviewState` | — | `client/src/hooks/useShiftHover.ts:34` |
| `handleMouseEnter` | `(image: LegacyImageData, e: React.MouseEvent) => void → client/src/hooks/useShiftHover.LegacyImageData, React (@types/react), MouseEvent (@types/react)` | — | `client/src/hooks/useShiftHover.ts:36` |
| `handlePreviewEnter` | `(content: PreviewContent, e: React.MouseEvent) => void → client/src/hooks/useShiftHover.PreviewContent, React (@types/react), MouseEvent (@types/react)` | — | `client/src/hooks/useShiftHover.ts:37` |
| `handleMouseMove` | `(e: React.MouseEvent) => void → React (@types/react), MouseEvent (@types/react)` | — | `client/src/hooks/useShiftHover.ts:38` |
| `handleMouseLeave` | `() => void` | — | `client/src/hooks/useShiftHover.ts:39` |

### `client/src/hooks/useThumbsApi.ThumbInfo` — interface — `client/src/hooks/useThumbsApi.ts:6-12`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `client/src/hooks/useThumbsApi.ts:7` |
| `path` | `string` | — | `client/src/hooks/useThumbsApi.ts:8` |
| `size` | `number` | — | `client/src/hooks/useThumbsApi.ts:9` |
| `timestamp` | `string` | — | `client/src/hooks/useThumbsApi.ts:10` |
| `order` | `number` | — | `client/src/hooks/useThumbsApi.ts:11` |

### `client/src/hooks/useThumbsApi.ZipInfo` — interface — `client/src/hooks/useThumbsApi.ts:14-20`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `client/src/hooks/useThumbsApi.ts:15` |
| `path` | `string` | — | `client/src/hooks/useThumbsApi.ts:16` |
| `size` | `number` | — | `client/src/hooks/useThumbsApi.ts:17` |
| `timestamp` | `string` | — | `client/src/hooks/useThumbsApi.ts:18` |
| `imageCount` | `number` | — | `client/src/hooks/useThumbsApi.ts:19` |

### `client/src/hooks/useThumbsApi.ZipImagePreview` — interface — `client/src/hooks/useThumbsApi.ts:22-26`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `client/src/hooks/useThumbsApi.ts:23` |
| `size` | `number` | — | `client/src/hooks/useThumbsApi.ts:24` |
| `dataUrl` | `string` | — | `client/src/hooks/useThumbsApi.ts:25` |

### `client/src/hooks/useVideoAspect.UseVideoAspectReturn` — interface — `client/src/hooks/useVideoAspect.ts:14-22`

| field | type | default | at | note |
|---|---|---|---|---|
| `aspect` | `number` | — | `client/src/hooks/useVideoAspect.ts:16` | width / height of the loaded video, or DEFAULT_ASPECT before metadata loads |
| `isPortrait` | `boolean` | — | `client/src/hooks/useVideoAspect.ts:17` |  |
| `readAspect` | `(el: HTMLVideoElement \| null) => void` | — | `client/src/hooks/useVideoAspect.ts:19` | Call from the <video> onLoadedMetadata handler |
| `reset` | `() => void` | — | `client/src/hooks/useVideoAspect.ts:21` | Call when the source changes, so prev/next re-measures instead of inheriting |

### `client/src/hooks/useVideoPlayback.UseVideoPlaybackOptions` — interface — `client/src/hooks/useVideoPlayback.ts:26-31`

| field | type | default | at | note |
|---|---|---|---|---|
| `onEscape` | `?: () => void` | — | `client/src/hooks/useVideoPlayback.ts:28` | Called when Escape is pressed (e.g., close a modal) |
| `keyboardControls` | `?: boolean` | — | `client/src/hooks/useVideoPlayback.ts:30` | Enable Space-to-pause keyboard shortcut (default: true) |

### `client/src/hooks/useVideoPlayback.UseVideoPlaybackReturn` — interface — `client/src/hooks/useVideoPlayback.ts:33-46`

| field | type | default | at | note |
|---|---|---|---|---|
| `videoRef` | `React.RefObject<HTMLVideoElement \| null> → React (@types/react), RefObject (@types/react)` | — | `client/src/hooks/useVideoPlayback.ts:34` |  |
| `isPlaying` | `boolean` | — | `client/src/hooks/useVideoPlayback.ts:35` |  |
| `playbackSpeed` | `number` | — | `client/src/hooks/useVideoPlayback.ts:36` |  |
| `handlePlayPause` | `() => void` | — | `client/src/hooks/useVideoPlayback.ts:37` |  |
| `handleSpeedChange` | `(speed: number) => void` | — | `client/src/hooks/useVideoPlayback.ts:38` |  |
| `videoEventHandlers` | `{ onLoadedMetadata: () => void; onPlay: () => void; onPause: () => void; onEnded: () => void; }` | — | `client/src/hooks/useVideoPlayback.ts:40` | Attach these to the <video> element |

### `client/src/hooks/useVideoPlayback.UseVideoPlaybackReturn.videoEventHandlers` — type — `client/src/hooks/useVideoPlayback.ts:40-45`

| field | type | default | at |
|---|---|---|---|
| `onLoadedMetadata` | `() => void` | — | `client/src/hooks/useVideoPlayback.ts:41` |
| `onPlay` | `() => void` | — | `client/src/hooks/useVideoPlayback.ts:42` |
| `onPause` | `() => void` | — | `client/src/hooks/useVideoPlayback.ts:43` |
| `onEnded` | `() => void` | — | `client/src/hooks/useVideoPlayback.ts:44` |

### `client/src/utils/fileActions.TrashResult` — interface — `client/src/utils/fileActions.ts:3-7`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `client/src/utils/fileActions.ts:4` |
| `trashPath` | `?: string` | — | `client/src/utils/fileActions.ts:5` |
| `error` | `?: string` | — | `client/src/utils/fileActions.ts:6` |

### `client/src/utils/fileActions.DiscardResult` — interface — `client/src/utils/fileActions.ts:9-12`

| field | type | default | at |
|---|---|---|---|
| `successCount` | `number` | — | `client/src/utils/fileActions.ts:10` |
| `failedCount` | `number` | — | `client/src/utils/fileActions.ts:11` |

### `client/src/utils/micGrading.Reading` — interface — `client/src/utils/micGrading.ts:24-34`

| field | type | default | at | note |
|---|---|---|---|---|
| `grade` | `Grade → client/src/utils/micGrading.Grade` | — | `client/src/utils/micGrading.ts:25` |  |
| `value` | `string \| null` | — | `client/src/utils/micGrading.ts:27` | Formatted value, or null when there is nothing to show. |
| `message` | `string \| null` | — | `client/src/utils/micGrading.ts:29` | The imperative. Required for orange/red, and the reason for grey. |
| `basis` | `string` | — | `client/src/utils/micGrading.ts:31` | Where the threshold comes from — surfaced by the "why?" affordance (UI rule 5). |
| `isConvention` | `boolean` | — | `client/src/utils/micGrading.ts:33` | True when the threshold is a convention rather than a published standard. |

### `client/src/utils/micGrading.LoudnessInput` — interface — `client/src/utils/micGrading.ts:73-77`

| field | type | default | at |
|---|---|---|---|
| `shortTermLufs` | `number` | — | `client/src/utils/micGrading.ts:74` |
| `windowFull` | `boolean` | — | `client/src/utils/micGrading.ts:75` |
| `windowFillRatio` | `number` | — | `client/src/utils/micGrading.ts:76` |

### `client/src/utils/micGrading.PeakInput` — interface — `client/src/utils/micGrading.ts:142-145`

| field | type | default | at |
|---|---|---|---|
| `samplePeakDbfs` | `number` | — | `client/src/utils/micGrading.ts:143` |
| `hasSignal` | `boolean` | — | `client/src/utils/micGrading.ts:144` |

### `client/src/utils/micGrading.ClipInput` — interface — `client/src/utils/micGrading.ts:192-196`

| field | type | default | at |
|---|---|---|---|
| `clipCount` | `number` | — | `client/src/utils/micGrading.ts:193` |
| `nearClipCount` | `number` | — | `client/src/utils/micGrading.ts:194` |
| `hasSignal` | `boolean` | — | `client/src/utils/micGrading.ts:195` |

### `client/src/utils/micTrajectory.SparkPoint` — interface — `client/src/utils/micTrajectory.ts:35-38`

| field | type | default | at |
|---|---|---|---|
| `t` | `number` | — | `client/src/utils/micTrajectory.ts:36` |
| `value` | `number \| null` | — | `client/src/utils/micTrajectory.ts:37` |

### `client/src/utils/micTrajectory.ChangeEvent` — interface — `client/src/utils/micTrajectory.ts:40-45`

| field | type | default | at | note |
|---|---|---|---|---|
| `t` | `number` | — | `client/src/utils/micTrajectory.ts:41` |  |
| `deltaDb` | `number` | — | `client/src/utils/micTrajectory.ts:42` |  |
| `label` | `string` | — | `client/src/utils/micTrajectory.ts:44` | Deliberately "detected" — a marker is a hypothesis, not an attributed cause. |

### `client/src/utils/micTrajectory.TrajectoryReading` — interface — `client/src/utils/micTrajectory.ts:47-54`

| field | type | default | at | note |
|---|---|---|---|---|
| `direction` | `Direction → client/src/utils/micTrajectory.Direction` | — | `client/src/utils/micTrajectory.ts:48` |  |
| `distanceDb` | `number \| null` | — | `client/src/utils/micTrajectory.ts:50` | Signed dB to the target centre. Positive = needs to come up. Null when unmeasurable. |
| `sparkline` | `SparkPoint[] → client/src/utils/micTrajectory.SparkPoint` | — | `client/src/utils/micTrajectory.ts:51` |  |
| `changeEvent` | `ChangeEvent \| null → client/src/utils/micTrajectory.ChangeEvent` | — | `client/src/utils/micTrajectory.ts:53` | Non-null only on the update where a change event is confirmed. |

### `client/src/utils/micTrajectory.PendingStep` — interface — `client/src/utils/micTrajectory.ts:62-67`

| field | type | default | at |
|---|---|---|---|
| `t` | `number` | — | `client/src/utils/micTrajectory.ts:63` |
| `deltaDb` | `number` | — | `client/src/utils/micTrajectory.ts:64` |
| `fromMedian` | `number` | — | `client/src/utils/micTrajectory.ts:65` |
| `toValue` | `number` | — | `client/src/utils/micTrajectory.ts:66` |

### `client/src/utils/micZones.TrackZone` — interface — `client/src/utils/micZones.ts:14-18`

| field | type | default | at |
|---|---|---|---|
| `kind` | `ZoneKind → client/src/utils/micZones.ZoneKind` | — | `client/src/utils/micZones.ts:15` |
| `startPct` | `number` | — | `client/src/utils/micZones.ts:16` |
| `widthPct` | `number` | — | `client/src/utils/micZones.ts:17` |

### `client/src/utils/micZones.TrackSpec` — interface — `client/src/utils/micZones.ts:20-25`

| field | type | default | at |
|---|---|---|---|
| `markerPct` | `number` | — | `client/src/utils/micZones.ts:21` |
| `zones` | `TrackZone[] → client/src/utils/micZones.TrackZone` | — | `client/src/utils/micZones.ts:22` |
| `poleLeft` | `string` | — | `client/src/utils/micZones.ts:23` |
| `poleRight` | `string` | — | `client/src/utils/micZones.ts:24` |

### `client/src/utils/projectFilters.FilterOptions` — interface — `client/src/utils/projectFilters.ts:11-16`

| field | type | default | at |
|---|---|---|---|
| `searchQuery` | `string` | — | `client/src/utils/projectFilters.ts:12` |
| `activeStages` | `Set<string>` | — | `client/src/utils/projectFilters.ts:13` |
| `activePreset` | `string` | — | `client/src/utils/projectFilters.ts:14` |
| `now` | `?: number` | — | `client/src/utils/projectFilters.ts:15` |

### `client/src/utils/segmentLanding.LandsAs` — type-union on `mode` — `client/src/utils/segmentLanding.ts:6-9`

CT-0107 R1: where an inbox take lands — the next segment (today's behaviour), in place of a segment, or in front of

| variant | shape | default | at |
|---|---|---|---|
| `next` | `{ mode: 'next' }` | — | `client/src/utils/segmentLanding.ts:7` |
| `replace` | `{ mode: 'replace'; segment: number }` | — | `client/src/utils/segmentLanding.ts:8` |
| `insert` | `{ mode: 'insert'; segment: number }` | — | `client/src/utils/segmentLanding.ts:9` |

### `client/src/utils/segmentLanding.LandsAs[mode=next]` — type — `client/src/utils/segmentLanding.ts:7`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'next'` | — | `client/src/utils/segmentLanding.ts:7` |

### `client/src/utils/segmentLanding.LandsAs[mode=replace]` — type — `client/src/utils/segmentLanding.ts:8`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'replace'` | — | `client/src/utils/segmentLanding.ts:8` |
| `segment` | `number` | — | `client/src/utils/segmentLanding.ts:8` |

### `client/src/utils/segmentLanding.LandsAs[mode=insert]` — type — `client/src/utils/segmentLanding.ts:9`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'insert'` | — | `client/src/utils/segmentLanding.ts:9` |
| `segment` | `number` | — | `client/src/utils/segmentLanding.ts:9` |

### `client/src/utils/segmentLanding.LandingOption` — interface — `client/src/utils/segmentLanding.ts:11-16`

| field | type | default | at | note |
|---|---|---|---|---|
| `value` | `string` | — | `client/src/utils/segmentLanding.ts:13` | Stable value for a <select>: `next`, `replace:2`, `insert:2`. |
| `label` | `string` | — | `client/src/utils/segmentLanding.ts:14` |  |
| `landsAs` | `LandsAs → client/src/utils/segmentLanding.LandsAs` | — | `client/src/utils/segmentLanding.ts:15` |  |

### `client/src/utils/srt.SrtEntry` — interface — `client/src/utils/srt.ts:10-15`

A single SRT entry (phrase with timing)

| field | type | default | at |
|---|---|---|---|
| `index` | `number` | — | `client/src/utils/srt.ts:11` |
| `startTime` | `number` | — | `client/src/utils/srt.ts:12` |
| `endTime` | `number` | — | `client/src/utils/srt.ts:13` |
| `text` | `string` | — | `client/src/utils/srt.ts:14` |

### `client/src/utils/srt.TimedWord` — interface — `client/src/utils/srt.ts:20-25`

A word with computed timing (for word-level highlighting)

| field | type | default | at |
|---|---|---|---|
| `word` | `string` | — | `client/src/utils/srt.ts:21` |
| `startTime` | `number` | — | `client/src/utils/srt.ts:22` |
| `endTime` | `number` | — | `client/src/utils/srt.ts:23` |
| `entryIndex` | `number` | — | `client/src/utils/srt.ts:24` |

### `client/src/utils/transcriptionCancel.CancelState` — interface — `client/src/utils/transcriptionCancel.ts:6-10`

| field | type | default | at | note |
|---|---|---|---|---|
| `can` | `boolean` | — | `client/src/utils/transcriptionCancel.ts:7` |  |
| `why` | `string` | — | `client/src/utils/transcriptionCancel.ts:9` | Shown beside a disabled button (and as its tooltip), or as the enabled button's tooltip. |

### `server/src/WatcherManager.WatcherConfig` — interface — `server/src/WatcherManager.ts:19-27`

WatcherManager centralizes all file system watchers.

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `server/src/WatcherManager.ts:20` |
| `pattern` | `string \| string[]` | — | `server/src/WatcherManager.ts:21` |
| `event` | `keyof ServerToClientEvents → shared/types.ServerToClientEvents` | — | `server/src/WatcherManager.ts:22` |
| `debounceMs` | `?: number` | — | `server/src/WatcherManager.ts:23` |
| `depth` | `?: number` | — | `server/src/WatcherManager.ts:24` |
| `ignored` | `?: RegExp` | — | `server/src/WatcherManager.ts:25` |
| `watchEvents` | `?: ('add' \| 'unlink' \| 'change' \| 'addDir' \| 'unlinkDir')[]` | — | `server/src/WatcherManager.ts:26` |

### `server/src/config/configManager.ConfigSaveResult` — type-union on `saved` — `server/src/config/configManager.ts:72`

| variant | shape | default | at |
|---|---|---|---|
| `true` | `{ saved: true }` | — | `server/src/config/configManager.ts:72` |
| `false` | `{ saved: false; reason: string }` | — | `server/src/config/configManager.ts:72` |

### `server/src/config/configManager.ConfigSaveResult[saved=false]` — type — `server/src/config/configManager.ts:72`

| field | type | default | at |
|---|---|---|---|
| `saved` | `false` | — | `server/src/config/configManager.ts:72` |
| `reason` | `string` | — | `server/src/config/configManager.ts:72` |

### `server/src/config/configManager.ConfigSaveResult[saved=true]` — type — `server/src/config/configManager.ts:72`

| field | type | default | at |
|---|---|---|---|
| `saved` | `true` | — | `server/src/config/configManager.ts:72` |

### `server/src/config/env.envSchema` — zod-object — `server/src/config/env.ts:5-9`

| field | type | default | at |
|---|---|---|---|
| `NODE_ENV` | `z.enum(['development', 'production', 'test']).default('development')` | `'development'` | `server/src/config/env.ts:6` |
| `PORT` | `z.coerce.number().int().positive().default(5101)` | `5101` | `server/src/config/env.ts:7` |
| `CLIENT_URL` | `z.string().url().default('http://localhost:5173')` | `'http://localhost:5173'` | `server/src/config/env.ts:8` |

### `server/src/door/busy.BusyItem` — interface — `server/src/door/busy.ts:19-22`

What FliHub is doing that a restart would break (brief strip-fixes, 7 Dec 2026): FliStudio's auto-update asks

| field | type | default | at |
|---|---|---|---|
| `what` | `string` | — | `server/src/door/busy.ts:20` |
| `since` | `?: string` | — | `server/src/door/busy.ts:21` |

### `server/src/door/busy.BusyTracker` — interface — `server/src/door/busy.ts:39-42`

The calls running now.

| field | type | default | at |
|---|---|---|---|
| `middleware` | `RequestHandler → RequestHandler (express)` | — | `server/src/door/busy.ts:40` |
| `now` | `() => BusyItem[] → server/src/door/busy.BusyItem` | — | `server/src/door/busy.ts:41` |

### `server/src/door/describe.DoorIdentity` — interface — `server/src/door/describe.ts:75-79`

| field | type | default | at |
|---|---|---|---|
| `gitSha` | `string \| null` | — | `server/src/door/describe.ts:76` |
| `startedAt` | `string` | — | `server/src/door/describe.ts:77` |
| `port` | `number` | — | `server/src/door/describe.ts:78` |

### `server/src/door/dispatch.RouteRequest` — interface — `server/src/door/dispatch.ts:15-19`

| field | type | default | at |
|---|---|---|---|
| `method` | `Route['method'] → server/src/events/routeTable.Route` | — | `server/src/door/dispatch.ts:16` |
| `path` | `string` | — | `server/src/door/dispatch.ts:17` |
| `body` | `Params \| null → server/src/door/dispatch.Params` | — | `server/src/door/dispatch.ts:18` |

### `server/src/door/dispatch.Answer` — interface — `server/src/door/dispatch.ts:98-102`

| field | type | default | at |
|---|---|---|---|
| `status` | `number` | — | `server/src/door/dispatch.ts:99` |
| `type` | `string` | — | `server/src/door/dispatch.ts:100` |
| `text` | `string` | — | `server/src/door/dispatch.ts:101` |

### `server/src/door/dispatch.RestBody` — interface — `server/src/door/dispatch.ts:144-148`

| field | type | default | at |
|---|---|---|---|
| `success` | `?: unknown` | — | `server/src/door/dispatch.ts:145` |
| `error` | `?: unknown` | — | `server/src/door/dispatch.ts:146` |
| `message` | `?: unknown` | — | `server/src/door/dispatch.ts:147` |

### `server/src/door/router.DoorDeps` — interface — `server/src/door/router.ts:8-16`

| field | type | default | at | note |
|---|---|---|---|---|
| `events` | `Pick<FlihubEvents, 'record' \| 'failed'> → server/src/events/seam.FlihubEvents` | — | `server/src/door/router.ts:10` | The call recorder, for the calls the door answers itself. A verb run through its route is recorded there. |
| `identity` | `DoorIdentity → server/src/door/describe.DoorIdentity` | — | `server/src/door/router.ts:11` |  |
| `context` | `() => Promise<{ brand: string; project: string } \| null>` | — | `server/src/door/router.ts:13` | The brand + project FliHub is pointed at, or null. |
| `busy` | `?: () => Array<{ what: string; since?: string }>` | — | `server/src/door/router.ts:15` | The work a restart would break (`door/busy.ts`); none when not given. |

### `server/src/events/routeTable.Input` — interface — `server/src/events/routeTable.ts:34-39`

One input a route reads from its query (a GET) or its body (the rest).

| field | type | default | at | note |
|---|---|---|---|---|
| `schema` | `InputSchema → server/src/events/routeTable.InputSchema` | — | `server/src/events/routeTable.ts:35` |  |
| `required` | `boolean` | — | `server/src/events/routeTable.ts:37` | The route refuses a call that leaves it out. |
| `description` | `string` | — | `server/src/events/routeTable.ts:38` |  |

### `server/src/events/routeTable.Route` — interface — `server/src/events/routeTable.ts:41-66`

| field | type | default | at | note |
|---|---|---|---|---|
| `method` | `Method → server/src/events/routeTable.Method` | — | `server/src/events/routeTable.ts:42` |  |
| `path` | `string` | — | `server/src/events/routeTable.ts:44` | The full Express path. |
| `verb` | `string` | — | `server/src/events/routeTable.ts:45` |  |
| `effect` | `Effect → server/src/events/routeTable.Effect` | — | `server/src/events/routeTable.ts:46` |  |
| `description` | `string` | — | `server/src/events/routeTable.ts:47` |  |
| `ids` | `?: Partial<Record<IdName, IdSource>> → server/src/events/routeTable.IdName, server/src/events/routeTable.IdSource` | — | `server/src/events/routeTable.ts:48` |  |
| `inputs` | `Readonly<Record<string, Input>> → server/src/events/routeTable.Input` | — | `server/src/events/routeTable.ts:50` | Every input the handler reads that is not an address part or an id: `{}` says it reads none. |
| `requiredIds` | `?: readonly IdName[] → server/src/events/routeTable.IdName` | — | `server/src/events/routeTable.ts:52` | Ids the handler refuses without, though they are not in its address. |
| `bodyType` | `?: `${string}#${string}`` | — | `server/src/events/routeTable.ts:57` | For a handler that passes its body on whole: the `file#Type` (from the repo root) of that body, |
| `star` | `?: true` | — | `server/src/events/routeTable.ts:58` |  |
| `door` | `?: true` | — | `server/src/events/routeTable.ts:60` | `POST /api/rpc`: the verb is in the body, and the door records it. |
| `when` | `?: readonly string[]` | — | `server/src/events/routeTable.ts:65` | For a verb with several routes: on `/api/rpc` this one is meant when any of these inputs is given. |

### `server/src/events/routeTable.NotVerb` — interface — `server/src/events/routeTable.ts:69-74`

A route that is not a verb, and so is not recorded: bytes, developer pages, the mic tick.

| field | type | default | at |
|---|---|---|---|
| `method` | `Method → server/src/events/routeTable.Method` | — | `server/src/events/routeTable.ts:70` |
| `path` | `string` | — | `server/src/events/routeTable.ts:71` |
| `verb` | `null` | — | `server/src/events/routeTable.ts:72` |
| `why` | `string` | — | `server/src/events/routeTable.ts:73` |

### `server/src/events/seam.CallContext` — interface — `server/src/events/seam.ts:70-73`

| field | type | default | at |
|---|---|---|---|
| `principal` | `string` | — | `server/src/events/seam.ts:71` |
| `ids` | `ReturnType<typeof readCallIds> → readCallIds (@flivideo/core)` | — | `server/src/events/seam.ts:72` |

### `server/src/events/seam.FlihubEvents` — interface — `server/src/events/seam.ts:117-129`

| field | type | default | at | note |
|---|---|---|---|---|
| `token` | `string` | — | `server/src/events/seam.ts:119` | This run's token: a caller that sends it may claim to be a person. |
| `record` | `(verb: string, input: unknown, req: Request): CallContext` | — | `server/src/events/seam.ts:121` | Record one call. Returns who made it and its ids. |
| `refused` | `(verb: string, input: unknown, req: Request): CallContext` | — | `server/src/events/seam.ts:123` | Record a call that is refused before it reaches its handler: never counted as a read. |
| `failed` | `(call: CallContext): void` | — | `server/src/events/seam.ts:125` | A recorded call was then refused or threw: it is sent as a change, on its own. |
| `middleware` | `RequestHandler → RequestHandler (express)` | — | `server/src/events/seam.ts:127` | Records the call a request is, then runs the rest of the request under it. |
| `flush` | `(): Promise<boolean>` | — | `server/src/events/seam.ts:128` |  |

### `server/src/routes/index.RecentRename` — interface — `server/src/routes/index.ts:59-68`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `string` | — | `server/src/routes/index.ts:60` |  |
| `originalPath` | `string` | — | `server/src/routes/index.ts:61` |  |
| `originalName` | `string` | — | `server/src/routes/index.ts:62` |  |
| `newPath` | `string` | — | `server/src/routes/index.ts:63` |  |
| `newName` | `string` | — | `server/src/routes/index.ts:64` |  |
| `timestamp` | `number` | — | `server/src/routes/index.ts:65` |  |
| `takeRename` | `?: boolean` | — | `server/src/routes/index.ts:67` | An existing take renamed in place (not an ingest promote): undo renames it back, transcripts and all. |

### `server/src/routes/query/recordings.UnifiedRecording` — interface — `server/src/routes/query/recordings.ts:20-21`

*extends* `QueryRecording`

*No annotated fields found — this shape declares its fields elsewhere.*

### `server/src/routes/thumbs.ThumbInfo` — interface — `server/src/routes/thumbs.ts:55-61`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/routes/thumbs.ts:56` |
| `path` | `string` | — | `server/src/routes/thumbs.ts:57` |
| `size` | `number` | — | `server/src/routes/thumbs.ts:58` |
| `timestamp` | `string` | — | `server/src/routes/thumbs.ts:59` |
| `order` | `number` | — | `server/src/routes/thumbs.ts:60` |

### `server/src/routes/thumbs.ZipInfo` — interface — `server/src/routes/thumbs.ts:63-69`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/routes/thumbs.ts:64` |
| `path` | `string` | — | `server/src/routes/thumbs.ts:65` |
| `size` | `number` | — | `server/src/routes/thumbs.ts:66` |
| `timestamp` | `string` | — | `server/src/routes/thumbs.ts:67` |
| `imageCount` | `number` | — | `server/src/routes/thumbs.ts:68` |

### `server/src/routes/thumbs.ZipImagePreview` — interface — `server/src/routes/thumbs.ts:71-75`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `server/src/routes/thumbs.ts:72` |
| `size` | `number` | — | `server/src/routes/thumbs.ts:73` |
| `dataUrl` | `string` | — | `server/src/routes/thumbs.ts:74` |

### `server/src/routes/transcriptions.Pass2Watch` — interface — `server/src/routes/transcriptions.ts:41-48`

FliTools' background pass 2 for a take FliHub transcribed: watched so it lands under the take's current name.

| field | type | default | at |
|---|---|---|---|
| `jobId` | `string` | — | `server/src/routes/transcriptions.ts:42` |
| `path` | `string` | — | `server/src/routes/transcriptions.ts:43` |
| `since` | `number` | — | `server/src/routes/transcriptions.ts:44` |
| `retried` | `?: boolean` | — | `server/src/routes/transcriptions.ts:45` |
| `status` | `?: 'queued' \| 'running'` | — | `server/src/routes/transcriptions.ts:46` |
| `phase` | `?: string` | — | `server/src/routes/transcriptions.ts:47` |

### `server/src/routes/transcriptions.FollowOptions` — interface — `server/src/routes/transcriptions.ts:50-55`

| field | type | default | at | note |
|---|---|---|---|---|
| `stateFile` | `?: string \| null` | — | `server/src/routes/transcriptions.ts:52` | Where the rename records and pass-2 watches survive a restart (null = memory only). |
| `pass2PollMs` | `?: number` | — | `server/src/routes/transcriptions.ts:54` | How often to ask FliTools about watched pass-2 jobs (0 = never on a timer; tests call checkPass2). |

### `server/src/scripts/scanProjects.Discrepancy` — interface — `server/src/scripts/scanProjects.ts:33-42`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `string` | — | `server/src/scripts/scanProjects.ts:34` |
| `projectPath` | `string` | — | `server/src/scripts/scanProjects.ts:35` |
| `type` | `DiscrepancyType → server/src/scripts/scanProjects.DiscrepancyType` | — | `server/src/scripts/scanProjects.ts:36` |
| `severity` | `DiscrepancySeverity → server/src/scripts/scanProjects.DiscrepancySeverity` | — | `server/src/scripts/scanProjects.ts:37` |
| `issue` | `string` | — | `server/src/scripts/scanProjects.ts:38` |
| `file` | `?: string` | — | `server/src/scripts/scanProjects.ts:39` |
| `details` | `?: string` | — | `server/src/scripts/scanProjects.ts:40` |
| `suggestion` | `?: string` | — | `server/src/scripts/scanProjects.ts:41` |

### `server/src/scripts/scanProjects.ProjectScanResult` — interface — `server/src/scripts/scanProjects.ts:44-49`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `string` | — | `server/src/scripts/scanProjects.ts:45` |
| `projectPath` | `string` | — | `server/src/scripts/scanProjects.ts:46` |
| `fileCount` | `number` | — | `server/src/scripts/scanProjects.ts:47` |
| `discrepancies` | `Discrepancy[] → server/src/scripts/scanProjects.Discrepancy` | — | `server/src/scripts/scanProjects.ts:48` |

### `server/src/scripts/scanProjects.ScanSummary` — interface — `server/src/scripts/scanProjects.ts:51-58`

| field | type | default | at |
|---|---|---|---|
| `scanDate` | `string` | — | `server/src/scripts/scanProjects.ts:52` |
| `projectsScanned` | `number` | — | `server/src/scripts/scanProjects.ts:53` |
| `projectsWithIssues` | `number` | — | `server/src/scripts/scanProjects.ts:54` |
| `totalIssues` | `number` | — | `server/src/scripts/scanProjects.ts:55` |
| `byType` | `Record<DiscrepancyType, number> → server/src/scripts/scanProjects.DiscrepancyType` | — | `server/src/scripts/scanProjects.ts:56` |
| `bySeverity` | `Record<DiscrepancySeverity, number> → server/src/scripts/scanProjects.DiscrepancySeverity` | — | `server/src/scripts/scanProjects.ts:57` |

### `server/src/utils/archiveInventory.BuildArchiveRowOpts` — interface — `server/src/utils/archiveInventory.ts:82-85`

| field | type | default | at |
|---|---|---|---|
| `projectsRoot` | `string` | — | `server/src/utils/archiveInventory.ts:83` |
| `holdingRoot` | `string \| null` | — | `server/src/utils/archiveInventory.ts:84` |

### `server/src/utils/aspectCheck.Size` — interface — `server/src/utils/aspectCheck.ts:18-21`

| field | type | default | at |
|---|---|---|---|
| `width` | `number` | — | `server/src/utils/aspectCheck.ts:19` |
| `height` | `number` | — | `server/src/utils/aspectCheck.ts:20` |

### `server/src/utils/aspectCheck.AspectCheckDeps` — interface — `server/src/utils/aspectCheck.ts:145-149`

| field | type | default | at |
|---|---|---|---|
| `probeFrame` | `(file: string) => Promise<Size \| null> → server/src/utils/aspectCheck.Size` | — | `server/src/utils/aspectCheck.ts:146` |
| `detectPicture` | `(file: string, durationSec?: number) => Promise<Size \| null> → server/src/utils/aspectCheck.Size` | — | `server/src/utils/aspectCheck.ts:147` |
| `now` | `() => Date` | — | `server/src/utils/aspectCheck.ts:148` |

### `server/src/utils/brands.BrandInfo` — interface — `server/src/utils/brands.ts:13-21`

| field | type | default | at |
|---|---|---|---|
| `key` | `string` | — | `server/src/utils/brands.ts:14` |
| `name` | `string` | — | `server/src/utils/brands.ts:15` |
| `root` | `string` | — | `server/src/utils/brands.ts:16` |
| `publishedPath` | `string \| null` | — | `server/src/utils/brands.ts:17` |
| `holdingPath` | `string \| null` | — | `server/src/utils/brands.ts:18` |
| `source` | `'brands.json' \| 'disk'` | — | `server/src/utils/brands.ts:19` |
| `active` | `boolean` | — | `server/src/utils/brands.ts:20` |

### `server/src/utils/brands.BrandsFileEntry` — interface — `server/src/utils/brands.ts:23-26`

| field | type | default | at |
|---|---|---|---|
| `name` | `?: string` | — | `server/src/utils/brands.ts:24` |
| `locations` | `?: { video_projects?: string; ssd_backup?: string }` | — | `server/src/utils/brands.ts:25` |

### `server/src/utils/brands.BrandsFileEntry.locations` — type — `server/src/utils/brands.ts:25`

| field | type | default | at |
|---|---|---|---|
| `video_projects` | `?: string` | — | `server/src/utils/brands.ts:25` |
| `ssd_backup` | `?: string` | — | `server/src/utils/brands.ts:25` |

### `server/src/utils/brollRegister.BrollRegisterInput` — interface — `server/src/utils/brollRegister.ts:23-31`

| field | type | default | at |
|---|---|---|---|
| `brand` | `string` | — | `server/src/utils/brollRegister.ts:24` |
| `project` | `string` | — | `server/src/utils/brollRegister.ts:25` |
| `file` | `string` | — | `server/src/utils/brollRegister.ts:26` |
| `title` | `?: string` | — | `server/src/utils/brollRegister.ts:27` |
| `tags` | `string[]` | — | `server/src/utils/brollRegister.ts:28` |
| `takeId` | `string` | — | `server/src/utils/brollRegister.ts:29` |
| `recordedAt` | `?: string` | — | `server/src/utils/brollRegister.ts:30` |

### `server/src/utils/brollRegister.BrollRegisterOk` — interface — `server/src/utils/brollRegister.ts:33-42`

| field | type | default | at | note |
|---|---|---|---|---|
| `ok` | `true` | — | `server/src/utils/brollRegister.ts:34` |  |
| `created` | `boolean` | — | `server/src/utils/brollRegister.ts:35` |  |
| `placed` | `string \| null` | — | `server/src/utils/brollRegister.ts:37` | Where FliStudio put the copy (place: 'copy'); null when the file was already registered. |
| `assetFile` | `string \| null` | — | `server/src/utils/brollRegister.ts:39` | The registered file, absolute (asset.file) — what we verify exists before clearing the take. |
| `assetId` | `string \| null` | — | `server/src/utils/brollRegister.ts:40` |  |
| `warnings` | `string[]` | — | `server/src/utils/brollRegister.ts:41` |  |

### `server/src/utils/brollRegister.BrollRegisterFail` — interface — `server/src/utils/brollRegister.ts:43-47`

| field | type | default | at |
|---|---|---|---|
| `ok` | `false` | — | `server/src/utils/brollRegister.ts:44` |
| `refusal` | `BrollRefusal → server/src/utils/brollRegister.BrollRefusal` | — | `server/src/utils/brollRegister.ts:45` |
| `message` | `string` | — | `server/src/utils/brollRegister.ts:46` |

### `server/src/utils/brollRegister.BrollRegisterResult` — type-union on `ok` — `server/src/utils/brollRegister.ts:48`

| variant | shape | default | at |
|---|---|---|---|
| `true` | `BrollRegisterOk` | — | `server/src/utils/brollRegister.ts:34` |
| `false` | `BrollRegisterFail` | — | `server/src/utils/brollRegister.ts:44` |

### `server/src/utils/chapterExtraction.SrtSegment` — interface — `server/src/utils/chapterExtraction.ts:31-37`

| field | type | default | at |
|---|---|---|---|
| `index` | `number` | — | `server/src/utils/chapterExtraction.ts:32` |
| `startSeconds` | `number` | — | `server/src/utils/chapterExtraction.ts:33` |
| `endSeconds` | `number` | — | `server/src/utils/chapterExtraction.ts:34` |
| `startTimestamp` | `string` | — | `server/src/utils/chapterExtraction.ts:35` |
| `text` | `string` | — | `server/src/utils/chapterExtraction.ts:36` |

### `server/src/utils/chapterExtraction.ChapterInfo` — interface — `server/src/utils/chapterExtraction.ts:40-46`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `server/src/utils/chapterExtraction.ts:41` |
| `sequence` | `number` | — | `server/src/utils/chapterExtraction.ts:42` |
| `name` | `string` | — | `server/src/utils/chapterExtraction.ts:43` |
| `transcriptPath` | `string` | — | `server/src/utils/chapterExtraction.ts:44` |
| `fileIndex` | `number` | — | `server/src/utils/chapterExtraction.ts:45` |

### `server/src/utils/chapterExtraction.MatchResult` — interface — `server/src/utils/chapterExtraction.ts:264-271`

| field | type | default | at |
|---|---|---|---|
| `segmentIndex` | `number` | — | `server/src/utils/chapterExtraction.ts:265` |
| `matchType` | `'exact_phrase' \| 'partial_words' \| 'similarity'` | — | `server/src/utils/chapterExtraction.ts:266` |
| `wordCount` | `number` | — | `server/src/utils/chapterExtraction.ts:267` |
| `wordsSkipped` | `number` | — | `server/src/utils/chapterExtraction.ts:268` |
| `similarityScore` | `?: number` | — | `server/src/utils/chapterExtraction.ts:269` |
| `similarityMethod` | `?: string` | — | `server/src/utils/chapterExtraction.ts:270` |

### `server/src/utils/chapterExtraction.InternalChapterResult` — interface — `server/src/utils/chapterExtraction.ts:549-553`

*extends* `ChapterMatch`

| field | type | default | at |
|---|---|---|---|
| `segmentIndex` | `?: number` | — | `server/src/utils/chapterExtraction.ts:550` |
| `transcriptText` | `?: string` | — | `server/src/utils/chapterExtraction.ts:551` |
| `matchResultInternal` | `?: MatchResult → server/src/utils/chapterExtraction.MatchResult` | — | `server/src/utils/chapterExtraction.ts:552` |

### `server/src/utils/chapterMove.MoveCandidate` — interface — `server/src/utils/chapterMove.ts:12-16`

Sequence numbers for takes MOVED into another chapter.

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/chapterMove.ts:13` |
| `chapter` | `string` | — | `server/src/utils/chapterMove.ts:14` |
| `sequence` | `number` | — | `server/src/utils/chapterMove.ts:15` |

### `server/src/utils/chapterRecording.SegmentInfo` — interface — `server/src/utils/chapterRecording.ts:14-21`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/chapterRecording.ts:15` |
| `path` | `string` | — | `server/src/utils/chapterRecording.ts:16` |
| `sequence` | `number` | — | `server/src/utils/chapterRecording.ts:17` |
| `label` | `string` | — | `server/src/utils/chapterRecording.ts:18` |
| `tags` | `string[]` | — | `server/src/utils/chapterRecording.ts:19` |
| `duration` | `number` | — | `server/src/utils/chapterRecording.ts:20` |

### `server/src/utils/chapterRecording.ChapterSegments` — interface — `server/src/utils/chapterRecording.ts:23-28`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `server/src/utils/chapterRecording.ts:24` |
| `label` | `string` | — | `server/src/utils/chapterRecording.ts:25` |
| `segments` | `SegmentInfo[] → server/src/utils/chapterRecording.SegmentInfo` | — | `server/src/utils/chapterRecording.ts:26` |
| `totalDuration` | `number` | — | `server/src/utils/chapterRecording.ts:27` |

### `server/src/utils/diskUtils.NodeDirent` — type — `server/src/utils/diskUtils.ts:39`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `server/src/utils/diskUtils.ts:39` |
| `isFile` | `(): boolean` | — | `server/src/utils/diskUtils.ts:39` |
| `parentPath` | `?: string` | — | `server/src/utils/diskUtils.ts:39` |
| `path` | `?: string` | — | `server/src/utils/diskUtils.ts:39` |

### `server/src/utils/finalMedia.FinalVideoInfo` — interface — `server/src/utils/finalMedia.ts:19-25`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `server/src/utils/finalMedia.ts:20` |
| `filename` | `string` | — | `server/src/utils/finalMedia.ts:21` |
| `size` | `number` | — | `server/src/utils/finalMedia.ts:22` |
| `version` | `?: number` | — | `server/src/utils/finalMedia.ts:23` |
| `location` | `FinalMediaLocation → server/src/utils/finalMedia.FinalMediaLocation` | — | `server/src/utils/finalMedia.ts:24` |

### `server/src/utils/finalMedia.FinalSrtInfo` — interface — `server/src/utils/finalMedia.ts:27-32`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `server/src/utils/finalMedia.ts:28` |
| `filename` | `string` | — | `server/src/utils/finalMedia.ts:29` |
| `size` | `number` | — | `server/src/utils/finalMedia.ts:30` |
| `location` | `FinalMediaLocation → server/src/utils/finalMedia.FinalMediaLocation` | — | `server/src/utils/finalMedia.ts:31` |

### `server/src/utils/finalMedia.AdditionalSegment` — interface — `server/src/utils/finalMedia.ts:34-38`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/finalMedia.ts:35` |
| `size` | `number` | — | `server/src/utils/finalMedia.ts:36` |
| `hasSrt` | `boolean` | — | `server/src/utils/finalMedia.ts:37` |

### `server/src/utils/finalMedia.FinalMediaResponse` — interface — `server/src/utils/finalMedia.ts:40-45`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `server/src/utils/finalMedia.ts:41` |
| `video` | `?: FinalVideoInfo → server/src/utils/finalMedia.FinalVideoInfo` | — | `server/src/utils/finalMedia.ts:42` |
| `srt` | `?: FinalSrtInfo → server/src/utils/finalMedia.FinalSrtInfo` | — | `server/src/utils/finalMedia.ts:43` |
| `additionalSegments` | `?: AdditionalSegment[] → server/src/utils/finalMedia.AdditionalSegment` | — | `server/src/utils/finalMedia.ts:44` |

### `server/src/utils/flitoolsClient.TranscriptHealth` — interface — `server/src/utils/flitoolsClient.ts:25-29`

| field | type | default | at |
|---|---|---|---|
| `suspect` | `boolean` | — | `server/src/utils/flitoolsClient.ts:26` |
| `reasons` | `string[]` | — | `server/src/utils/flitoolsClient.ts:27` |
| `retried` | `?: boolean` | — | `server/src/utils/flitoolsClient.ts:28` |

### `server/src/utils/flitoolsClient.FlitoolsJobView` — interface — `server/src/utils/flitoolsClient.ts:31-55`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `string` | — | `server/src/utils/flitoolsClient.ts:32` |  |
| `status` | `'queued' \| 'running' \| 'done' \| 'failed'` | — | `server/src/utils/flitoolsClient.ts:33` |  |
| `pct` | `?: number` | — | `server/src/utils/flitoolsClient.ts:34` |  |
| `phase` | `?: string` | — | `server/src/utils/flitoolsClient.ts:35` |  |
| `health` | `?: TranscriptHealth → server/src/utils/flitoolsClient.TranscriptHealth` | — | `server/src/utils/flitoolsClient.ts:36` |  |
| `error` | `?: unknown` | — | `server/src/utils/flitoolsClient.ts:37` |  |
| `upgrade` | `?: { jobId: string \| null; status: 'queued' \| 'running' \| 'done' \| 'failed' \| 'none'; provider?: string; why?: string }` | — | `server/src/utils/flitoolsClient.ts:39` | On a fast job: FliTools' background edit-grade pass 2 for the same content. |
| `note` | `?: string` | — | `server/src/utils/flitoolsClient.ts:41` | On an edit job: why it did not replace the transcript ("the recording changed or is gone…"). |
| `upgraded` | `?: boolean` | — | `server/src/utils/flitoolsClient.ts:42` |  |
| `result` | `?: { transcript?: { engine?: { name?: string; model?: string }; health?: TranscriptHealth; source?: { sha256?: string }; verbatim?: boolean; }… → server/src/utils/flitoolsClient.TranscriptHealth` | — | `server/src/utils/flitoolsClient.ts:43` |  |

### `server/src/utils/flitoolsClient.FlitoolsJobView.upgrade` — type — `server/src/utils/flitoolsClient.ts:39`

| field | type | default | at |
|---|---|---|---|
| `jobId` | `string \| null` | — | `server/src/utils/flitoolsClient.ts:39` |
| `status` | `'queued' \| 'running' \| 'done' \| 'failed' \| 'none'` | — | `server/src/utils/flitoolsClient.ts:39` |
| `provider` | `?: string` | — | `server/src/utils/flitoolsClient.ts:39` |
| `why` | `?: string` | — | `server/src/utils/flitoolsClient.ts:39` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.result` — type — `server/src/utils/flitoolsClient.ts:43-54`

| field | type | default | at |
|---|---|---|---|
| `transcript` | `?: { engine?: { name?: string; model?: string }; health?: TranscriptHealth; source?: { sha256?: string }; verbatim?: boolean; } → server/src/utils/flitoolsClient.TranscriptHealth` | — | `server/src/utils/flitoolsClient.ts:44` |
| `reused` | `?: null \| 'cache' \| 'beside'` | — | `server/src/utils/flitoolsClient.ts:50` |
| `files` | `?: { json: string; srt: string; txt: string } \| null` | — | `server/src/utils/flitoolsClient.ts:51` |
| `saveError` | `?: string` | — | `server/src/utils/flitoolsClient.ts:52` |
| `trashed` | `?: string[]` | — | `server/src/utils/flitoolsClient.ts:53` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.result.transcript` — type — `server/src/utils/flitoolsClient.ts:44-49`

| field | type | default | at |
|---|---|---|---|
| `engine` | `?: { name?: string; model?: string }` | — | `server/src/utils/flitoolsClient.ts:45` |
| `health` | `?: TranscriptHealth → server/src/utils/flitoolsClient.TranscriptHealth` | — | `server/src/utils/flitoolsClient.ts:46` |
| `source` | `?: { sha256?: string }` | — | `server/src/utils/flitoolsClient.ts:47` |
| `verbatim` | `?: boolean` | — | `server/src/utils/flitoolsClient.ts:48` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.result.transcript.engine` — type — `server/src/utils/flitoolsClient.ts:45`

| field | type | default | at |
|---|---|---|---|
| `name` | `?: string` | — | `server/src/utils/flitoolsClient.ts:45` |
| `model` | `?: string` | — | `server/src/utils/flitoolsClient.ts:45` |

### `server/src/utils/flitoolsClient.FlitoolsJobView.result.transcript.source` — type — `server/src/utils/flitoolsClient.ts:47`

| field | type | default | at |
|---|---|---|---|
| `sha256` | `?: string` | — | `server/src/utils/flitoolsClient.ts:47` |

### `server/src/utils/flitoolsClient.FlitoolsClient` — interface — `server/src/utils/flitoolsClient.ts:69-82`

| field | type | default | at | note |
|---|---|---|---|---|
| `baseUrl` | `string` | — | `server/src/utils/flitoolsClient.ts:70` |  |
| `submit` | `(path: string, opts?: { force?: boolean; forceSave?: boolean; language?: string; tier?: 'fast' \| 'edit' \| 'both' }): Promise<Flitools…` | — | `server/src/utils/flitoolsClient.ts:71` |  |
| `job` | `(id: string): Promise<FlitoolsJobView>` | — | `server/src/utils/flitoolsClient.ts:75` |  |
| `cancel` | `(id: string): Promise<FlitoolsCancelResult>` | — | `server/src/utils/flitoolsClient.ts:81` | FliTools `transcribe.cancel` (JSON-RPC, POST /api/rpc): only a QUEUED edit-grade job can be cancelled. A running |

### `server/src/utils/flitoolsClient.FlitoolsCancelResult` — interface — `server/src/utils/flitoolsClient.ts:84-88`

| field | type | default | at |
|---|---|---|---|
| `id` | `string` | — | `server/src/utils/flitoolsClient.ts:85` |
| `cancelled` | `boolean` | — | `server/src/utils/flitoolsClient.ts:86` |
| `status` | `string` | — | `server/src/utils/flitoolsClient.ts:87` |

### `server/src/utils/flitoolsClient.RunOptions` — interface — `server/src/utils/flitoolsClient.ts:159-169`

| field | type | default | at | note |
|---|---|---|---|---|
| `force` | `?: boolean` | — | `server/src/utils/flitoolsClient.ts:160` |  |
| `forceSave` | `?: boolean` | — | `server/src/utils/flitoolsClient.ts:161` |  |
| `language` | `?: string` | — | `server/src/utils/flitoolsClient.ts:162` |  |
| `pollMs` | `?: number` | — | `server/src/utils/flitoolsClient.ts:163` |  |
| `onProgress` | `?: (view: FlitoolsJobView) => void → server/src/utils/flitoolsClient.FlitoolsJobView` | — | `server/src/utils/flitoolsClient.ts:164` |  |
| `onSubmit` | `?: (view: FlitoolsJobView) => void → server/src/utils/flitoolsClient.FlitoolsJobView` | — | `server/src/utils/flitoolsClient.ts:166` | Each submit's answer (the first, and a resubmit after FliTools forgot the job): which FliTools job this is. |
| `isAborted` | `?: () => boolean` | — | `server/src/utils/flitoolsClient.ts:167` |  |
| `sleep` | `?: (ms: number) => Promise<void>` | — | `server/src/utils/flitoolsClient.ts:168` |  |

### `server/src/utils/micCheckStore.StartSessionInput` — interface — `server/src/utils/micCheckStore.ts:57-62`

| field | type | default | at |
|---|---|---|---|
| `device` | `MicCheckDevice → shared/types.MicCheckDevice` | — | `server/src/utils/micCheckStore.ts:58` |
| `projectCode` | `?: string \| null` | — | `server/src/utils/micCheckStore.ts:59` |
| `workletVersion` | `?: string \| null` | — | `server/src/utils/micCheckStore.ts:60` |
| `constraints` | `?: MicCheckSession['constraints'] → shared/types.MicCheckSession` | — | `server/src/utils/micCheckStore.ts:61` |

### `server/src/utils/micCheckStore.FinishSessionInput` — interface — `server/src/utils/micCheckStore.ts:264-270`

| field | type | default | at | note |
|---|---|---|---|---|
| `sessionId` | `string` | — | `server/src/utils/micCheckStore.ts:265` |  |
| `probe` | `?: MicCheckSession['probe'] → shared/types.MicCheckSession` | — | `server/src/utils/micCheckStore.ts:266` |  |
| `constraints` | `?: MicCheckSession['constraints'] → shared/types.MicCheckSession` | — | `server/src/utils/micCheckStore.ts:267` |  |
| `notMeasured` | `?: MicCheckNotMeasured[] → shared/types.MicCheckNotMeasured` | — | `server/src/utils/micCheckStore.ts:269` | Extra caller-supplied not-measured entries, merged with the derived ones. |

### `server/src/utils/nextProjectCode.SeriesCode` — interface — `server/src/utils/nextProjectCode.ts:21-24`

| field | type | default | at |
|---|---|---|---|
| `letter` | `string` | — | `server/src/utils/nextProjectCode.ts:22` |
| `num` | `number` | — | `server/src/utils/nextProjectCode.ts:23` |

### `server/src/utils/nextProjectCode.NextCodeResult` — interface — `server/src/utils/nextProjectCode.ts:71-79`

| field | type | default | at |
|---|---|---|---|
| `state` | `'ok' \| 'empty' \| 'unreadable' \| 'exhausted'` | — | `server/src/utils/nextProjectCode.ts:72` |
| `next` | `string \| null` | — | `server/src/utils/nextProjectCode.ts:73` |
| `highest` | `string \| null` | — | `server/src/utils/nextProjectCode.ts:74` |
| `root` | `string` | — | `server/src/utils/nextProjectCode.ts:75` |
| `reason` | `?: string` | — | `server/src/utils/nextProjectCode.ts:76` |
| `seeded` | `?: boolean` | — | `server/src/utils/nextProjectCode.ts:77` |
| `raisesMark` | `?: boolean` | — | `server/src/utils/nextProjectCode.ts:78` |

### `server/src/utils/openContext.ContextDeps` — interface — `server/src/utils/openContext.ts:46-55`

| field | type | default | at | note |
|---|---|---|---|---|
| `getConfig` | `() => Config → shared/types.Config` | — | `server/src/utils/openContext.ts:47` |  |
| `updateConfig` | `(patch: Partial<Config>) => Config → shared/types.Config` | — | `server/src/utils/openContext.ts:48` |  |
| `emit` | `?: (event: 'projects:changed' \| 'recordings:changed' \| 'context:changed', data?: OpenContextState) => void → shared/contextSchemas.OpenContextState` | — | `server/src/utils/openContext.ts:49` |  |
| `home` | `?: string` | — | `server/src/utils/openContext.ts:51` | Home for brands.json, ~/.fli/machine.json and the A5 rewrite. Default os.homedir(). |
| `launchStampPath` | `?: string` | — | `server/src/utils/openContext.ts:53` | File remembering the last applied launch id. Omit to always apply. |
| `log` | `?: (line: string) => void` | — | `server/src/utils/openContext.ts:54` |  |

### `server/src/utils/openContext.ApplyResult` — type-union on `kind` — `server/src/utils/openContext.ts:57-60`

| variant | shape | default | at |
|---|---|---|---|
| `applied` | `{ kind: 'applied'; state: OpenContextState }` | — | `server/src/utils/openContext.ts:58` |
| `missing` | `{ kind: 'missing'; missing: OpenContextArg[] }` | — | `server/src/utils/openContext.ts:59` |
| `refused` | `{ kind: 'refused'; status: 400 \| 404 \| 409 \| 503; refusal: ContextRefusal }` | — | `server/src/utils/openContext.ts:60` |

### `server/src/utils/openContext.ApplyResult[kind=applied]` — type — `server/src/utils/openContext.ts:58`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'applied'` | — | `server/src/utils/openContext.ts:58` |
| `state` | `OpenContextState → shared/contextSchemas.OpenContextState` | — | `server/src/utils/openContext.ts:58` |

### `server/src/utils/openContext.ApplyResult[kind=missing]` — type — `server/src/utils/openContext.ts:59`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'missing'` | — | `server/src/utils/openContext.ts:59` |
| `missing` | `OpenContextArg[] → shared/contextSchemas.OpenContextArg` | — | `server/src/utils/openContext.ts:59` |

### `server/src/utils/openContext.ApplyResult[kind=refused]` — type — `server/src/utils/openContext.ts:60`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'refused'` | — | `server/src/utils/openContext.ts:60` |
| `status` | `400 \| 404 \| 409 \| 503` | — | `server/src/utils/openContext.ts:60` |
| `refusal` | `ContextRefusal → shared/contextSchemas.ContextRefusal` | — | `server/src/utils/openContext.ts:60` |

### `server/src/utils/openContext.Resolution` — type-union on `kind` — `server/src/utils/openContext.ts:64-66`

| variant | shape | default | at |
|---|---|---|---|
| `resolved` | `{ kind: 'resolved'; brand: Brand; root: string; project: string \| null }` | — | `server/src/utils/openContext.ts:65` |
| `refused` | `{ kind: 'refused'; status: 400 \| 404 \| 409 \| 503; refusal: ContextRefusal }` | — | `server/src/utils/openContext.ts:66` |

### `server/src/utils/openContext.Resolution[kind=resolved]` — type — `server/src/utils/openContext.ts:65`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'resolved'` | — | `server/src/utils/openContext.ts:65` |
| `brand` | `Brand → Brand (@flivideo/core)` | — | `server/src/utils/openContext.ts:65` |
| `root` | `string` | — | `server/src/utils/openContext.ts:65` |
| `project` | `string \| null` | — | `server/src/utils/openContext.ts:65` |

### `server/src/utils/openContext.Resolution[kind=refused]` — type — `server/src/utils/openContext.ts:66`

| field | type | default | at |
|---|---|---|---|
| `kind` | `'refused'` | — | `server/src/utils/openContext.ts:66` |
| `status` | `400 \| 404 \| 409 \| 503` | — | `server/src/utils/openContext.ts:66` |
| `refusal` | `ContextRefusal → shared/contextSchemas.ContextRefusal` | — | `server/src/utils/openContext.ts:66` |

### `server/src/utils/projectStats.ProjectStatsRaw` — interface — `server/src/utils/projectStats.ts:51-94`

Raw project stats - the core data before formatting for specific APIs

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `server/src/utils/projectStats.ts:52` |
| `projectPath` | `string` | — | `server/src/utils/projectStats.ts:53` |
| `ships` | `import('../../../shared/types.js').ProjectShips → shared/types.ProjectShips` | — | `server/src/utils/projectStats.ts:55` |
| `shipsDeclared` | `boolean` | — | `server/src/utils/projectStats.ts:56` |
| `totalFiles` | `number` | — | `server/src/utils/projectStats.ts:59` |
| `chapterCount` | `number` | — | `server/src/utils/projectStats.ts:60` |
| `transcriptSync` | `TranscriptSyncStatus → shared/types.TranscriptSyncStatus` | — | `server/src/utils/projectStats.ts:63` |
| `transcriptPercent` | `number` | — | `server/src/utils/projectStats.ts:64` |
| `imageCount` | `number` | — | `server/src/utils/projectStats.ts:67` |
| `thumbCount` | `number` | — | `server/src/utils/projectStats.ts:68` |
| `createdAt` | `string \| null` | — | `server/src/utils/projectStats.ts:71` |
| `lastModified` | `string \| null` | — | `server/src/utils/projectStats.ts:72` |
| `stage` | `ProjectStage → shared/types.ProjectStage` | — | `server/src/utils/projectStats.ts:75` |
| `priority` | `ProjectPriority → shared/types.ProjectPriority` | — | `server/src/utils/projectStats.ts:76` |
| `hasInbox` | `boolean` | — | `server/src/utils/projectStats.ts:79` |
| `hasAssets` | `boolean` | — | `server/src/utils/projectStats.ts:80` |
| `hasChapters` | `boolean` | — | `server/src/utils/projectStats.ts:81` |
| `inboxCount` | `number` | — | `server/src/utils/projectStats.ts:82` |
| `chapterVideoCount` | `number` | — | `server/src/utils/projectStats.ts:83` |
| `hasFinal` | `boolean` | — | `server/src/utils/projectStats.ts:87` |
| `finalMedia` | `?: { video?: { filename: string; size: number }; srt?: { filename: string }; } \| null` | — | `server/src/utils/projectStats.ts:90` |

### `server/src/utils/projectStats.GetProjectStatsOptions` — interface — `server/src/utils/projectStats.ts:99-101`

Options for computing project stats

| field | type | default | at |
|---|---|---|---|
| `includeFinalMedia` | `?: boolean` | — | `server/src/utils/projectStats.ts:100` |

### `server/src/utils/recordingArtifacts.RecordingArtifact` — interface — `server/src/utils/recordingArtifacts.ts:17-26`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `ArtifactKind → server/src/utils/recordingArtifacts.ArtifactKind` | — | `server/src/utils/recordingArtifacts.ts:18` |  |
| `label` | `string` | — | `server/src/utils/recordingArtifacts.ts:20` | Human-facing label for the confirmation dialog, e.g. "Transcript (.srt)" |
| `path` | `string` | — | `server/src/utils/recordingArtifacts.ts:22` | Absolute path on disk |
| `filename` | `string` | — | `server/src/utils/recordingArtifacts.ts:24` | Basename, used as the destination name inside -trash/ |
| `size` | `number` | — | `server/src/utils/recordingArtifacts.ts:25` |  |

### `server/src/utils/reporters.ProjectSummary` — interface — `server/src/utils/reporters.ts:26-40`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `server/src/utils/reporters.ts:27` |
| `stage` | `string` | — | `server/src/utils/reporters.ts:28` |
| `priority` | `string` | — | `server/src/utils/reporters.ts:29` |
| `ships` | `?: string` | — | `server/src/utils/reporters.ts:30` |
| `shipsDeclared` | `?: boolean` | — | `server/src/utils/reporters.ts:31` |
| `stats` | `{ recordings: number; chapters: number; transcriptPercent: number; images: number; thumbs: number; }` | — | `server/src/utils/reporters.ts:32` |
| `lastModified` | `string \| null` | — | `server/src/utils/reporters.ts:39` |

### `server/src/utils/reporters.ProjectSummary.stats` — type — `server/src/utils/reporters.ts:32-38`

| field | type | default | at |
|---|---|---|---|
| `recordings` | `number` | — | `server/src/utils/reporters.ts:33` |
| `chapters` | `number` | — | `server/src/utils/reporters.ts:34` |
| `transcriptPercent` | `number` | — | `server/src/utils/reporters.ts:35` |
| `images` | `number` | — | `server/src/utils/reporters.ts:36` |
| `thumbs` | `number` | — | `server/src/utils/reporters.ts:37` |

### `server/src/utils/reporters.ProjectDetail` — interface — `server/src/utils/reporters.ts:43-69`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `server/src/utils/reporters.ts:44` |
| `title` | `?: string` | — | `server/src/utils/reporters.ts:45` |
| `ships` | `?: string` | — | `server/src/utils/reporters.ts:46` |
| `shipsDeclared` | `?: boolean` | — | `server/src/utils/reporters.ts:47` |
| `path` | `string` | — | `server/src/utils/reporters.ts:48` |
| `stage` | `string` | — | `server/src/utils/reporters.ts:49` |
| `priority` | `string` | — | `server/src/utils/reporters.ts:50` |
| `stats` | `{ recordings: number; chapters: number; transcripts: { matched: number; missing: number; orphaned: number; }; images: number; thumbs: numbe…` | — | `server/src/utils/reporters.ts:51` |
| `finalMedia` | `{ video?: { filename: string; size: number }; srt?: { filename: string }; } \| null` | — | `server/src/utils/reporters.ts:63` |
| `createdAt` | `string \| null` | — | `server/src/utils/reporters.ts:67` |
| `lastModified` | `string \| null` | — | `server/src/utils/reporters.ts:68` |

### `server/src/utils/reporters.ProjectDetail.stats` — type — `server/src/utils/reporters.ts:51-62`

| field | type | default | at |
|---|---|---|---|
| `recordings` | `number` | — | `server/src/utils/reporters.ts:52` |
| `chapters` | `number` | — | `server/src/utils/reporters.ts:53` |
| `transcripts` | `{ matched: number; missing: number; orphaned: number; }` | — | `server/src/utils/reporters.ts:54` |
| `images` | `number` | — | `server/src/utils/reporters.ts:59` |
| `thumbs` | `number` | — | `server/src/utils/reporters.ts:60` |
| `totalDuration` | `number \| null` | — | `server/src/utils/reporters.ts:61` |

### `server/src/utils/reporters.ProjectDetail.stats.transcripts` — type — `server/src/utils/reporters.ts:54-58`

| field | type | default | at |
|---|---|---|---|
| `matched` | `number` | — | `server/src/utils/reporters.ts:55` |
| `missing` | `number` | — | `server/src/utils/reporters.ts:56` |
| `orphaned` | `number` | — | `server/src/utils/reporters.ts:57` |

### `server/src/utils/reporters.Recording` — interface — `server/src/utils/reporters.ts:71-81`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/reporters.ts:72` |
| `chapter` | `string` | — | `server/src/utils/reporters.ts:73` |
| `sequence` | `string` | — | `server/src/utils/reporters.ts:74` |
| `name` | `string` | — | `server/src/utils/reporters.ts:75` |
| `tags` | `string[]` | — | `server/src/utils/reporters.ts:76` |
| `folder` | `'recordings' \| 'safe'` | — | `server/src/utils/reporters.ts:77` |
| `size` | `number` | — | `server/src/utils/reporters.ts:78` |
| `duration` | `number \| null` | — | `server/src/utils/reporters.ts:79` |
| `hasTranscript` | `boolean` | — | `server/src/utils/reporters.ts:80` |

### `server/src/utils/reporters.Transcript` — interface — `server/src/utils/reporters.ts:83-91`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/reporters.ts:84` |
| `chapter` | `string` | — | `server/src/utils/reporters.ts:85` |
| `sequence` | `string` | — | `server/src/utils/reporters.ts:86` |
| `name` | `string` | — | `server/src/utils/reporters.ts:87` |
| `size` | `number` | — | `server/src/utils/reporters.ts:88` |
| `preview` | `?: string` | — | `server/src/utils/reporters.ts:89` |
| `content` | `?: string` | — | `server/src/utils/reporters.ts:90` |

### `server/src/utils/reporters.Chapter` — interface — `server/src/utils/reporters.ts:93-101`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `server/src/utils/reporters.ts:94` |
| `name` | `string` | — | `server/src/utils/reporters.ts:95` |
| `displayName` | `string` | — | `server/src/utils/reporters.ts:96` |
| `timestamp` | `string \| null` | — | `server/src/utils/reporters.ts:97` |
| `timestampSeconds` | `number \| null` | — | `server/src/utils/reporters.ts:98` |
| `recordingCount` | `number` | — | `server/src/utils/reporters.ts:99` |
| `hasTranscript` | `boolean` | — | `server/src/utils/reporters.ts:100` |

### `server/src/utils/reporters.Image` — interface — `server/src/utils/reporters.ts:103-111`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/reporters.ts:104` |
| `chapter` | `string` | — | `server/src/utils/reporters.ts:105` |
| `sequence` | `string` | — | `server/src/utils/reporters.ts:106` |
| `imageOrder` | `string` | — | `server/src/utils/reporters.ts:107` |
| `variant` | `string \| null` | — | `server/src/utils/reporters.ts:108` |
| `label` | `string` | — | `server/src/utils/reporters.ts:109` |
| `size` | `number` | — | `server/src/utils/reporters.ts:110` |

### `server/src/utils/reporters.ExportData` — interface — `server/src/utils/reporters.ts:406-413`

| field | type | default | at |
|---|---|---|---|
| `exportedAt` | `?: string` | — | `server/src/utils/reporters.ts:407` |
| `project` | `?: ProjectDetail → server/src/utils/reporters.ProjectDetail` | — | `server/src/utils/reporters.ts:408` |
| `recordings` | `?: Recording[] → server/src/utils/reporters.Recording` | — | `server/src/utils/reporters.ts:409` |
| `transcripts` | `?: Transcript[] → server/src/utils/reporters.Transcript` | — | `server/src/utils/reporters.ts:410` |
| `chapters` | `?: Chapter[] → server/src/utils/reporters.Chapter` | — | `server/src/utils/reporters.ts:411` |
| `images` | `?: Image[] → server/src/utils/reporters.Image` | — | `server/src/utils/reporters.ts:412` |

### `server/src/utils/responses.ErrorResponse` — interface — `server/src/utils/responses.ts:14-17`

Standard error response format

| field | type | default | at |
|---|---|---|---|
| `success` | `false` | — | `server/src/utils/responses.ts:15` |
| `error` | `string` | — | `server/src/utils/responses.ts:16` |

### `server/src/utils/s3Utils.MigrationActions` — interface — `server/src/utils/s3Utils.ts:8-13`

| field | type | default | at |
|---|---|---|---|
| `delete` | `string[]` | — | `server/src/utils/s3Utils.ts:9` |
| `toPrep` | `Array<{ from: string; to: string }>` | — | `server/src/utils/s3Utils.ts:10` |
| `toPost` | `Array<{ from: string; to: string }>` | — | `server/src/utils/s3Utils.ts:11` |
| `conflicts` | `Array<{ file: string; reason: string }>` | — | `server/src/utils/s3Utils.ts:12` |

### `server/src/utils/safeDelete.SafeDeleteRule` — interface — `server/src/utils/safeDelete.ts:8-15`

| field | type | default | at |
|---|---|---|---|
| `rootDir` | `string` | — | `server/src/utils/safeDelete.ts:9` |
| `allowedSuffix` | `string` | — | `server/src/utils/safeDelete.ts:10` |
| `description` | `string` | — | `server/src/utils/safeDelete.ts:11` |
| `includeSubfolders` | `?: boolean` | — | `server/src/utils/safeDelete.ts:14` |

### `server/src/utils/safeDelete.SafeDeleteResult` — interface — `server/src/utils/safeDelete.ts:17-21`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `server/src/utils/safeDelete.ts:18` |
| `deleted` | `Array<{ name: string; size: number }>` | — | `server/src/utils/safeDelete.ts:19` |
| `error` | `?: string` | — | `server/src/utils/safeDelete.ts:20` |

### `server/src/utils/safeMigration.MigrationResult` — interface — `server/src/utils/safeMigration.ts:17-21`

| field | type | default | at |
|---|---|---|---|
| `migrated` | `number` | — | `server/src/utils/safeMigration.ts:18` |
| `errors` | `string[]` | — | `server/src/utils/safeMigration.ts:19` |
| `skipped` | `string[]` | — | `server/src/utils/safeMigration.ts:20` |

### `server/src/utils/scanning.ProjectTimestamps` — interface — `server/src/utils/scanning.ts:87-90`

Project timestamp result

| field | type | default | at |
|---|---|---|---|
| `createdAt` | `string \| null` | — | `server/src/utils/scanning.ts:88` |
| `lastModified` | `string \| null` | — | `server/src/utils/scanning.ts:89` |

### `server/src/utils/scanning.ProjectIndicators` — interface — `server/src/utils/scanning.ts:163-169`

FR-80/FR-82: Project content indicators with counts

| field | type | default | at |
|---|---|---|---|
| `hasInbox` | `boolean` | — | `server/src/utils/scanning.ts:164` |
| `hasAssets` | `boolean` | — | `server/src/utils/scanning.ts:165` |
| `hasChapters` | `boolean` | — | `server/src/utils/scanning.ts:166` |
| `inboxCount` | `number` | — | `server/src/utils/scanning.ts:167` |
| `chapterVideoCount` | `number` | — | `server/src/utils/scanning.ts:168` |

### `server/src/utils/segmentOps.SegmentOpInput` — type-union on `mode` — `server/src/utils/segmentOps.ts:39-59`

| variant | shape | default | at |
|---|---|---|---|
| `replace` | `{ mode: 'replace'; chapter: string; segment: number; source: string; name?: string; tags?: string[]; }` | — | `server/src/utils/segmentOps.ts:41` |
| `insert` | `{ mode: 'insert'; chapter: string; before: number; source: string; name: string; tags?: string[]; }` | — | `server/src/utils/segmentOps.ts:49` |
| `reorder` | `{ mode: 'reorder'; chapter: string; segment: number; direction: 'up' \| 'down' }` | — | `server/src/utils/segmentOps.ts:56` |
| `delete` | `{ mode: 'delete'; chapter: string; segment: number }` | — | `server/src/utils/segmentOps.ts:57` |
| `send` | `{ mode: 'send'; chapter: string; sources: string[]; name: string; tags?: string[] }` | — | `server/src/utils/segmentOps.ts:59` |

### `server/src/utils/segmentOps.SegmentOpInput[mode=replace]` — type — `server/src/utils/segmentOps.ts:40-47`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'replace'` | — | `server/src/utils/segmentOps.ts:41` |
| `chapter` | `string` | — | `server/src/utils/segmentOps.ts:42` |
| `segment` | `number` | — | `server/src/utils/segmentOps.ts:43` |
| `source` | `string` | — | `server/src/utils/segmentOps.ts:44` |
| `name` | `?: string` | — | `server/src/utils/segmentOps.ts:45` |
| `tags` | `?: string[]` | — | `server/src/utils/segmentOps.ts:46` |

### `server/src/utils/segmentOps.SegmentOpInput[mode=insert]` — type — `server/src/utils/segmentOps.ts:48-55`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'insert'` | — | `server/src/utils/segmentOps.ts:49` |
| `chapter` | `string` | — | `server/src/utils/segmentOps.ts:50` |
| `before` | `number` | — | `server/src/utils/segmentOps.ts:51` |
| `source` | `string` | — | `server/src/utils/segmentOps.ts:52` |
| `name` | `string` | — | `server/src/utils/segmentOps.ts:53` |
| `tags` | `?: string[]` | — | `server/src/utils/segmentOps.ts:54` |

### `server/src/utils/segmentOps.SegmentOpInput[mode=reorder]` — type — `server/src/utils/segmentOps.ts:56`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'reorder'` | — | `server/src/utils/segmentOps.ts:56` |
| `chapter` | `string` | — | `server/src/utils/segmentOps.ts:56` |
| `segment` | `number` | — | `server/src/utils/segmentOps.ts:56` |
| `direction` | `'up' \| 'down'` | — | `server/src/utils/segmentOps.ts:56` |

### `server/src/utils/segmentOps.SegmentOpInput[mode=delete]` — type — `server/src/utils/segmentOps.ts:57`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'delete'` | — | `server/src/utils/segmentOps.ts:57` |
| `chapter` | `string` | — | `server/src/utils/segmentOps.ts:57` |
| `segment` | `number` | — | `server/src/utils/segmentOps.ts:57` |

### `server/src/utils/segmentOps.SegmentOpInput[mode=send]` — type — `server/src/utils/segmentOps.ts:59`

| field | type | default | at |
|---|---|---|---|
| `mode` | `'send'` | — | `server/src/utils/segmentOps.ts:59` |
| `chapter` | `string` | — | `server/src/utils/segmentOps.ts:59` |
| `sources` | `string[]` | — | `server/src/utils/segmentOps.ts:59` |
| `name` | `string` | — | `server/src/utils/segmentOps.ts:59` |
| `tags` | `?: string[]` | — | `server/src/utils/segmentOps.ts:59` |

### `server/src/utils/segmentOps.Blocker` — interface — `server/src/utils/segmentOps.ts:71-76`

| field | type | default | at | note |
|---|---|---|---|---|
| `kind` | `BlockerKind → server/src/utils/segmentOps.BlockerKind` | — | `server/src/utils/segmentOps.ts:72` |  |
| `file` | `?: string` | — | `server/src/utils/segmentOps.ts:74` | The take or file it is about, when there is one. |
| `detail` | `string` | — | `server/src/utils/segmentOps.ts:75` |  |

### `server/src/utils/segmentOps.Step` — interface — `server/src/utils/segmentOps.ts:87-90`

One file move, absolute paths, in the order it ran.

| field | type | default | at |
|---|---|---|---|
| `from` | `string` | — | `server/src/utils/segmentOps.ts:88` |
| `to` | `string` | — | `server/src/utils/segmentOps.ts:89` |

### `server/src/utils/segmentOps.JournalEntry` — interface — `server/src/utils/segmentOps.ts:92-112`

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `string` | — | `server/src/utils/segmentOps.ts:93` |  |
| `at` | `string` | — | `server/src/utils/segmentOps.ts:94` |  |
| `op` | `SegmentOpInput → server/src/utils/segmentOps.SegmentOpInput` | — | `server/src/utils/segmentOps.ts:95` |  |
| `summary` | `string` | — | `server/src/utils/segmentOps.ts:97` | One line a person can read: "replaced 06-1-old.mov with 06-1-new.mov". |
| `steps` | `Step[] → server/src/utils/segmentOps.Step` | — | `server/src/utils/segmentOps.ts:98` |  |
| `renamed` | `Array<{ from: string; to: string }>` | — | `server/src/utils/segmentOps.ts:100` | Recording renames applied to `.flihub-state.json` (old filename → new filename). |
| `removed` | `Array<{ filename: string; entry: RecordingState; index: number }> → shared/types.RecordingState` | — | `server/src/utils/segmentOps.ts:102` | State entries dropped because their take went to the trash, with their place; undo puts them back there. |
| `promoted` | `Array<{ source: string; filename: string }>` | — | `server/src/utils/segmentOps.ts:104` | The inbox takes promoted into the chapter, in order (undo sends each back to where it came from). |
| `createdDirs` | `string[]` | — | `server/src/utils/segmentOps.ts:106` | Folders this op created; undo removes them again when empty. |
| `pending` | `?: boolean` | — | `server/src/utils/segmentOps.ts:108` | Written before the first move and cleared once the state is updated: a crash in between still leaves the moves. |
| `undoneAt` | `?: string` | — | `server/src/utils/segmentOps.ts:109` |  |
| `set` | `?: string \| null` | — | `server/src/utils/segmentOps.ts:111` | Recording sets: the set this change ran in (null/absent without sets). Undo replays it there. |

### `server/src/utils/segmentOps.Journal` — interface — `server/src/utils/segmentOps.ts:114-117`

| field | type | default | at |
|---|---|---|---|
| `version` | `1` | — | `server/src/utils/segmentOps.ts:115` |
| `entries` | `JournalEntry[] → server/src/utils/segmentOps.JournalEntry` | — | `server/src/utils/segmentOps.ts:116` |

### `server/src/utils/segmentOps.SegmentOpDeps` — interface — `server/src/utils/segmentOps.ts:119-125`

| field | type | default | at | note |
|---|---|---|---|---|
| `activeJob` | `TranscriptionJob \| null → shared/types.TranscriptionJob` | — | `server/src/utils/segmentOps.ts:120` |  |
| `queue` | `TranscriptionJob[] → shared/types.TranscriptionJob` | — | `server/src/utils/segmentOps.ts:121` |  |
| `inboxDir` | `?: string` | — | `server/src/utils/segmentOps.ts:123` | Where takes are sent in from (the watch folder); a source outside it is refused. |
| `now` | `?: () => Date` | — | `server/src/utils/segmentOps.ts:124` |  |

### `server/src/utils/segmentOps.Take` — interface — `server/src/utils/segmentOps.ts:127-133`

| field | type | default | at | note |
|---|---|---|---|---|
| `filename` | `string` | — | `server/src/utils/segmentOps.ts:128` |  |
| `chapter` | `string` | — | `server/src/utils/segmentOps.ts:129` |  |
| `segment` | `number` | — | `server/src/utils/segmentOps.ts:130` |  |
| `rest` | `string` | — | `server/src/utils/segmentOps.ts:132` | Everything after `NN-S-`, extension included: `intro-CTA.mov`. |

### `server/src/utils/segmentOps.Plan` — interface — `server/src/utils/segmentOps.ts:260-268`

| field | type | default | at | note |
|---|---|---|---|---|
| `summary` | `string` | — | `server/src/utils/segmentOps.ts:261` |  |
| `trash` | `Take[] → server/src/utils/segmentOps.Take` | — | `server/src/utils/segmentOps.ts:263` | Takes whose files go to the trash. |
| `moves` | `Array<{ take: Take; segment: number }> → server/src/utils/segmentOps.Take` | — | `server/src/utils/segmentOps.ts:265` | Takes that change segment number. |
| `promote` | `Array<{ source: string; filename: string }>` | — | `server/src/utils/segmentOps.ts:267` | The inbox takes promoted into the chapter, in order. |

### `server/src/utils/segmentOps.Prepared` — interface — `server/src/utils/segmentOps.ts:658-665`

Everything an operation will do, planned and guarded, before a single file moves.

| field | type | default | at |
|---|---|---|---|
| `paths` | `ProjectPaths → shared/paths.ProjectPaths` | — | `server/src/utils/segmentOps.ts:659` |
| `plan` | `Plan → server/src/utils/segmentOps.Plan` | — | `server/src/utils/segmentOps.ts:660` |
| `id` | `string` | — | `server/src/utils/segmentOps.ts:661` |
| `trashSteps` | `Step[] → server/src/utils/segmentOps.Step` | — | `server/src/utils/segmentOps.ts:662` |
| `moving` | `Array<{ from: string; to: string; tmp: string }>` | — | `server/src/utils/segmentOps.ts:663` |
| `promoteSteps` | `Step[] → server/src/utils/segmentOps.Step` | — | `server/src/utils/segmentOps.ts:664` |

### `server/src/utils/segmentOps.SegmentOpPreview` — interface — `server/src/utils/segmentOps.ts:770-778`

What an operation would do, for a confirmation that shows exactly that.

| field | type | default | at | note |
|---|---|---|---|---|
| `summary` | `string` | — | `server/src/utils/segmentOps.ts:771` |  |
| `trashed` | `string[]` | — | `server/src/utils/segmentOps.ts:773` | Files that would go to `-trash/`, relative to the project. |
| `renamed` | `Array<{ from: string; to: string }>` | — | `server/src/utils/segmentOps.ts:775` | Recording renames (old filename → new filename), in chapter order. |
| `promoted` | `string[]` | — | `server/src/utils/segmentOps.ts:777` | Recordings that would land from the inbox. |

### `server/src/utils/soundHoles.SoundHoleDeps` — interface — `server/src/utils/soundHoles.ts:153-156`

| field | type | default | at |
|---|---|---|---|
| `readLevels` | `(file: string) => Promise<ArrayLike<number>>` | — | `server/src/utils/soundHoles.ts:154` |
| `now` | `() => Date` | — | `server/src/utils/soundHoles.ts:155` |

### `server/src/utils/storageActivityLog.ReadStorageActivityOpts` — interface — `server/src/utils/storageActivityLog.ts:40-44`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `?: string` | — | `server/src/utils/storageActivityLog.ts:41` |
| `limit` | `?: number` | — | `server/src/utils/storageActivityLog.ts:42` |
| `logPath` | `?: string` | — | `server/src/utils/storageActivityLog.ts:43` |

### `server/src/utils/storageTree.GetStorageTreeOpts` — interface — `server/src/utils/storageTree.ts:283-287`

| field | type | default | at |
|---|---|---|---|
| `projectsRoot` | `string` | — | `server/src/utils/storageTree.ts:284` |
| `holdingRoot` | `string \| null` | — | `server/src/utils/storageTree.ts:285` |
| `publishedRoot` | `string \| null` | — | `server/src/utils/storageTree.ts:286` |

### `server/src/utils/telemetry.TranscriptionLogEntry` — interface — `server/src/utils/telemetry.ts:19-31`

| field | type | default | at |
|---|---|---|---|
| `startTimestamp` | `string` | — | `server/src/utils/telemetry.ts:20` |
| `endTimestamp` | `string` | — | `server/src/utils/telemetry.ts:21` |
| `project` | `string` | — | `server/src/utils/telemetry.ts:22` |
| `filename` | `string` | — | `server/src/utils/telemetry.ts:23` |
| `path` | `string` | — | `server/src/utils/telemetry.ts:24` |
| `videoDurationSec` | `number` | — | `server/src/utils/telemetry.ts:25` |
| `transcriptionDurationSec` | `number` | — | `server/src/utils/telemetry.ts:26` |
| `ratio` | `number` | — | `server/src/utils/telemetry.ts:27` |
| `fileSizeBytes` | `number` | — | `server/src/utils/telemetry.ts:28` |
| `model` | `string` | — | `server/src/utils/telemetry.ts:29` |
| `success` | `boolean` | — | `server/src/utils/telemetry.ts:30` |

### `server/src/utils/transcriptFollow.TakeRename` — interface — `server/src/utils/transcriptFollow.ts:22-26`

| field | type | default | at |
|---|---|---|---|
| `from` | `string` | — | `server/src/utils/transcriptFollow.ts:23` |
| `to` | `string` | — | `server/src/utils/transcriptFollow.ts:24` |
| `at` | `number` | — | `server/src/utils/transcriptFollow.ts:25` |

### `shared/apiRegistry.ApiParameter` — interface — `shared/apiRegistry.ts:10-20`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `shared/apiRegistry.ts:11` |
| `type` | `ParameterType → shared/apiRegistry.ParameterType` | — | `shared/apiRegistry.ts:12` |
| `dataType` | `DataType → shared/apiRegistry.DataType` | — | `shared/apiRegistry.ts:13` |
| `description` | `?: string` | — | `shared/apiRegistry.ts:14` |
| `required` | `?: boolean` | — | `shared/apiRegistry.ts:15` |
| `enum` | `?: string[]` | — | `shared/apiRegistry.ts:16` |
| `example` | `?: any` | — | `shared/apiRegistry.ts:18` |
| `properties` | `?: ApiParameter[] → shared/apiRegistry.ApiParameter` | — | `shared/apiRegistry.ts:19` |

### `shared/apiRegistry.ApiEndpoint` — interface — `shared/apiRegistry.ts:22-32`

| field | type | default | at |
|---|---|---|---|
| `id` | `string` | — | `shared/apiRegistry.ts:23` |
| `method` | `HttpMethod → shared/apiRegistry.HttpMethod` | — | `shared/apiRegistry.ts:24` |
| `path` | `string` | — | `shared/apiRegistry.ts:25` |
| `group` | `string` | — | `shared/apiRegistry.ts:26` |
| `description` | `string` | — | `shared/apiRegistry.ts:27` |
| `parameters` | `ApiParameter[] → shared/apiRegistry.ApiParameter` | — | `shared/apiRegistry.ts:28` |
| `exampleResponse` | `?: any` | — | `shared/apiRegistry.ts:30` |
| `notes` | `?: string` | — | `shared/apiRegistry.ts:31` |

### `shared/contextSchemas.NonEmpty` — zod-scalar — `shared/contextSchemas.ts:9`

`z.string().min(1)`

### `shared/contextSchemas.HubContextSchema` — zod-object — `shared/contextSchemas.ts:18-26`

*aliases* `HubContext` `shared/contextSchemas.ts:27`

| field | type | default | at |
|---|---|---|---|
| `brand` | `NonEmpty → shared/contextSchemas.NonEmpty` | — | `shared/contextSchemas.ts:19` |
| `root` | `NonEmpty → shared/contextSchemas.NonEmpty` | — | `shared/contextSchemas.ts:20` |
| `project` | `NonEmpty → shared/contextSchemas.NonEmpty` | — | `shared/contextSchemas.ts:21` |
| `projectDir` | `NonEmpty → shared/contextSchemas.NonEmpty` | — | `shared/contextSchemas.ts:22` |
| `projectId` | `z.string().nullable()` | — | `shared/contextSchemas.ts:23` |
| `membership` | `z.enum(['member', 'folder'])` | — | `shared/contextSchemas.ts:24` |
| `video` | `VideoFolderName.optional() → VideoFolderName (@flivideo/core)` | — | `shared/contextSchemas.ts:25` |

### `shared/contextSchemas.ContextRefusalSchema` — zod-object — `shared/contextSchemas.ts:48-52`

*aliases* `ContextRefusal` `shared/contextSchemas.ts:53`

| field | type | default | at |
|---|---|---|---|
| `code` | `z.enum(REFUSAL_CODES) → shared/contextSchemas.REFUSAL_CODES` | — | `shared/contextSchemas.ts:49` |
| `reason` | `z.string()` | — | `shared/contextSchemas.ts:50` |
| `candidates` | `z.array(z.string()).optional()` | — | `shared/contextSchemas.ts:51` |

### `shared/contextSchemas.OpenContextStateSchema` — zod-object — `shared/contextSchemas.ts:55-59`

*aliases* `OpenContextState` `shared/contextSchemas.ts:60`

| field | type | default | at |
|---|---|---|---|
| `context` | `HubContextSchema.nullable() → shared/contextSchemas.HubContextSchema` | — | `shared/contextSchemas.ts:56` |
| `missing` | `z.array(OpenContextArgSchema) → shared/contextSchemas.OpenContextArgSchema` | — | `shared/contextSchemas.ts:57` |
| `refused` | `ContextRefusalSchema.optional() → shared/contextSchemas.ContextRefusalSchema` | — | `shared/contextSchemas.ts:58` |

### `shared/naming.ParsedRecording` — interface — `shared/naming.ts:159-163`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/naming.ts:160` |
| `sequence` | `string \| null` | — | `shared/naming.ts:161` |
| `name` | `string` | — | `shared/naming.ts:162` |

### `shared/naming.ParsedImageAsset` — interface — `shared/naming.ts:165-171`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/naming.ts:166` |
| `sequence` | `string` | — | `shared/naming.ts:167` |
| `imageOrder` | `string` | — | `shared/naming.ts:168` |
| `variant` | `string \| null` | — | `shared/naming.ts:169` |
| `label` | `string` | — | `shared/naming.ts:170` |

### `shared/naming.ParseOptions` — interface — `shared/naming.ts:180-189`

Options for parsing functions

| field | type | default | at | note |
|---|---|---|---|---|
| `lenient` | `?: boolean` | — | `shared/naming.ts:188` | When true, accepts 1-2 digit chapters (for reading legacy files). |

### `shared/paths.ProjectPaths` — interface — `shared/paths.ts:116-140`

| field | type | default | at | note |
|---|---|---|---|---|
| `project` | `string` | — | `shared/paths.ts:117` |  |
| `layout` | `ProjectLayout → ProjectLayout (@flivideo/core)` | — | `shared/paths.ts:118` |  |
| `recordings` | `string` | — | `shared/paths.ts:119` |  |
| `broll` | `string` | — | `shared/paths.ts:120` |  |
| `safe` | `string` | — | `shared/paths.ts:121` |  |
| `chapters` | `string` | — | `shared/paths.ts:122` |  |
| `trash` | `string` | — | `shared/paths.ts:123` |  |
| `assets` | `string` | — | `shared/paths.ts:124` |  |
| `images` | `string` | — | `shared/paths.ts:125` |  |
| `thumbs` | `string` | — | `shared/paths.ts:126` |  |
| `transcripts` | `string` | — | `shared/paths.ts:127` |  |
| `final` | `string` | — | `shared/paths.ts:128` |  |
| `s3Staging` | `string` | — | `shared/paths.ts:129` |  |
| `inbox` | `string` | — | `shared/paths.ts:131` |  |
| `inboxRaw` | `string` | — | `shared/paths.ts:132` |  |
| `inboxDataset` | `string` | — | `shared/paths.ts:133` |  |
| `inboxPresentation` | `string` | — | `shared/paths.ts:134` |  |
| `stateFile` | `string` | — | `shared/paths.ts:136` |  |
| `chapterOverrides` | `string` | — | `shared/paths.ts:137` |  |
| `set` | `string \| null` | — | `shared/paths.ts:139` | Recording sets: the set these recordings/transcripts/state paths are for; null without sets. |

### `shared/types.FileInfo` — interface — `shared/types.ts:6-14`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `shared/types.ts:7` |
| `filename` | `string` | — | `shared/types.ts:8` |
| `timestamp` | `string` | — | `shared/types.ts:9` |
| `size` | `number` | — | `shared/types.ts:10` |
| `duration` | `?: number` | — | `shared/types.ts:11` |
| `aspectCheck` | `?: AspectCheck → shared/types.AspectCheck` | — | `shared/types.ts:12` |
| `soundHoles` | `?: SoundHoleCheck → shared/types.SoundHoleCheck` | — | `shared/types.ts:13` |

### `shared/types.SoundHole` — interface — `shared/types.ts:19-26`

| field | type | default | at | note |
|---|---|---|---|---|
| `start` | `number` | — | `shared/types.ts:20` |  |
| `end` | `number` | — | `shared/types.ts:21` |  |
| `duration` | `number` | — | `shared/types.ts:22` |  |
| `floorDb` | `number` | — | `shared/types.ts:23` |  |
| `cuts` | `'word-end' \| 'word-start' \| 'both'` | — | `shared/types.ts:25` | Which side of the hole is speech: it chops a word's end, a word's start, or both. |

### `shared/types.SoundHoleCheck` — interface — `shared/types.ts:27-33`

| field | type | default | at | note |
|---|---|---|---|---|
| `status` | `'ok' \| 'holes' \| 'unknown'` | — | `shared/types.ts:29` | ok (checked, none) · holes (shout) · unknown (could not read the audio — NOT clean) |
| `holes` | `SoundHole[] → shared/types.SoundHole` | — | `shared/types.ts:30` |  |
| `message` | `string` | — | `shared/types.ts:31` |  |
| `checkedAt` | `string` | — | `shared/types.ts:32` |  |

### `shared/types.AspectCheck` — interface — `shared/types.ts:39-50`

| field | type | default | at | note |
|---|---|---|---|---|
| `status` | `'ok' \| 'mismatch' \| 'skipped' \| 'unknown'` | — | `shared/types.ts:41` | ok · mismatch (shout) · skipped (project has no aspect set) · unknown (could not probe) |
| `expected` | `?: ProjectAspectValue → shared/types.ProjectAspectValue` | — | `shared/types.ts:42` |  |
| `frame` | `?: { width: number; height: number }` | — | `shared/types.ts:44` | The file's display size (rotation applied). |
| `picture` | `?: { width: number; height: number } \| null` | — | `shared/types.ts:46` | The real picture inside any black bars (ffmpeg cropdetect); null when it could not be read. |
| `message` | `string` | — | `shared/types.ts:48` | Human sentence: what was expected, what arrived, and the fix. |
| `checkedAt` | `string` | — | `shared/types.ts:49` |  |

### `shared/types.AspectCheck.frame` — type — `shared/types.ts:44`

| field | type | default | at |
|---|---|---|---|
| `width` | `number` | — | `shared/types.ts:44` |
| `height` | `number` | — | `shared/types.ts:44` |

### `shared/types.ChapterFilter` — interface — `shared/types.ts:53-56`

| field | type | default | at |
|---|---|---|---|
| `min` | `?: number` | — | `shared/types.ts:54` |
| `max` | `?: number` | — | `shared/types.ts:55` |

### `shared/types.CommonName` — interface — `shared/types.ts:59-64`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `shared/types.ts:60` |
| `autoSequence` | `?: boolean` | — | `shared/types.ts:61` |
| `suggestTags` | `?: string[]` | — | `shared/types.ts:62` |
| `chapterFilter` | `?: 'all' \| ChapterFilter → shared/types.ChapterFilter` | — | `shared/types.ts:63` |

### `shared/types.Config` — interface — `shared/types.ts:66-93`

| field | type | default | at |
|---|---|---|---|
| `watchDirectory` | `string` | — | `shared/types.ts:67` |
| `projectDirectory` | `string` | — | `shared/types.ts:70` |
| `projectsRootDirectory` | `?: string` | — | `shared/types.ts:72` |
| `activeProject` | `?: string` | — | `shared/types.ts:73` |
| `fileExtensions` | `string[]` | — | `shared/types.ts:74` |
| `availableTags` | `string[]` | — | `shared/types.ts:75` |
| `commonNames` | `CommonName[] → shared/types.CommonName` | — | `shared/types.ts:76` |
| `imageSourceDirectory` | `string` | — | `shared/types.ts:77` |
| `projectPriorities` | `?: Record<string, 'pinned'>` | — | `shared/types.ts:78` |
| `projectStageOverrides` | `?: Record<string, ProjectStage> → shared/types.ProjectStage` | — | `shared/types.ts:79` |
| `projectCodeHighWater` | `?: Record<string, string>` | — | `shared/types.ts:80` |
| `projectStages` | `?: ProjectStage[] → shared/types.ProjectStage` | — | `shared/types.ts:81` |
| `chapterRecordings` | `?: ChapterRecordingConfig → shared/types.ChapterRecordingConfig` | — | `shared/types.ts:82` |
| `glingDictionary` | `?: string[]` | — | `shared/types.ts:83` |
| `poemWuiUrl` | `?: string` | — | `shared/types.ts:84` |
| `brandConfigPath` | `?: string` | — | `shared/types.ts:85` |
| `machineRole` | `?: MachineRole → shared/types.MachineRole` | — | `shared/types.ts:86` |
| `diskThresholds` | `?: DiskThresholds → shared/types.DiskThresholds` | — | `shared/types.ts:87` |
| `holdingPath` | `?: string` | — | `shared/types.ts:88` |
| `publishedPath` | `?: string` | — | `shared/types.ts:89` |
| `whisperBinary` | `?: string` | — | `shared/types.ts:90` |
| `whisperModel` | `?: string` | — | `shared/types.ts:91` |
| `whisperLanguage` | `?: string` | — | `shared/types.ts:92` |

### `shared/types.DiskSizeData` — interface — `shared/types.ts:96-111`

| field | type | default | at |
|---|---|---|---|
| `rec` | `number` | — | `shared/types.ts:97` |
| `trash` | `number` | — | `shared/types.ts:98` |
| `other` | `number` | — | `shared/types.ts:99` |
| `total` | `number` | — | `shared/types.ts:100` |
| `calculatedAt` | `string` | — | `shared/types.ts:101` |
| `heldAt` | `?: string` | — | `shared/types.ts:103` |
| `holdingPath` | `?: string` | — | `shared/types.ts:104` |
| `detail` | `?: { other: Record<string, number>; // subfolder name → bytes (e.g. { "final": 38000000, "assets": 1000000 }) recTopFiles: Array<{ name: strin…` | — | `shared/types.ts:106` |

### `shared/types.DiskSizeData.detail` — type — `shared/types.ts:106-110`

| field | type | default | at |
|---|---|---|---|
| `other` | `Record<string, number>` | — | `shared/types.ts:107` |
| `recTopFiles` | `Array<{ name: string; size: number }>` | — | `shared/types.ts:108` |
| `trashFiles` | `Array<{ name: string; size: number }>` | — | `shared/types.ts:109` |

### `shared/types.TrashSummaryResponse` — interface — `shared/types.ts:115-124`

| field | type | default | at | note |
|---|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:116` |  |
| `exists` | `?: boolean` | — | `shared/types.ts:117` |  |
| `fileCount` | `?: number` | — | `shared/types.ts:119` | Every file in -trash/, subfolders included (what DELETE empties). |
| `totalBytes` | `?: number` | — | `shared/types.ts:120` |  |
| `nestedCount` | `?: number` | — | `shared/types.ts:122` | The part of fileCount inside subfolders. |
| `error` | `?: string` | — | `shared/types.ts:123` |  |

### `shared/types.DiskThresholdConfig` — interface — `shared/types.ts:127-131`

| field | type | default | at |
|---|---|---|---|
| `faint` | `string \| null` | — | `shared/types.ts:128` |
| `amber` | `string \| null` | — | `shared/types.ts:129` |
| `red` | `string \| null` | — | `shared/types.ts:130` |

### `shared/types.DiskThresholds` — interface — `shared/types.ts:134-142`

| field | type | default | at |
|---|---|---|---|
| `stagePenaltyMultiplier` | `number` | — | `shared/types.ts:135` |
| `columns` | `{ trash: DiskThresholdConfig; rec: DiskThresholdConfig; other: DiskThresholdConfig; total: DiskThresholdConfig; } → shared/types.DiskThresholdConfig` | — | `shared/types.ts:136` |

### `shared/types.DiskThresholds.columns` — type — `shared/types.ts:136-141`

| field | type | default | at |
|---|---|---|---|
| `trash` | `DiskThresholdConfig → shared/types.DiskThresholdConfig` | — | `shared/types.ts:137` |
| `rec` | `DiskThresholdConfig → shared/types.DiskThresholdConfig` | — | `shared/types.ts:138` |
| `other` | `DiskThresholdConfig → shared/types.DiskThresholdConfig` | — | `shared/types.ts:139` |
| `total` | `DiskThresholdConfig → shared/types.DiskThresholdConfig` | — | `shared/types.ts:140` |

### `shared/types.HoldVerification` — interface — `shared/types.ts:151-157`

| field | type | default | at |
|---|---|---|---|
| `localFiles` | `number` | — | `shared/types.ts:152` |
| `holdingFiles` | `number` | — | `shared/types.ts:153` |
| `localBytes` | `number` | — | `shared/types.ts:154` |
| `holdingBytes` | `number` | — | `shared/types.ts:155` |
| `match` | `boolean` | — | `shared/types.ts:156` |

### `shared/types.HoldStatus` — interface — `shared/types.ts:160-166`

| field | type | default | at |
|---|---|---|---|
| `location` | `HoldLocation → shared/types.HoldLocation` | — | `shared/types.ts:161` |
| `holdingPath` | `?: string` | — | `shared/types.ts:162` |
| `heldAt` | `?: string` | — | `shared/types.ts:163` |
| `ssdMounted` | `boolean` | — | `shared/types.ts:164` |
| `verification` | `?: HoldVerification → shared/types.HoldVerification` | — | `shared/types.ts:165` |

### `shared/types.ArchiveRow` — interface — `shared/types.ts:175-188`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `string` | — | `shared/types.ts:176` |
| `projectPath` | `string` | — | `shared/types.ts:177` |
| `localBytes` | `number` | — | `shared/types.ts:178` |
| `heldBytes` | `number` | — | `shared/types.ts:179` |
| `held` | `boolean` | — | `shared/types.ts:180` |
| `state` | `ArchiveState → shared/types.ArchiveState` | — | `shared/types.ts:181` |
| `lastTouched` | `string \| null` | — | `shared/types.ts:182` |
| `degraded` | `?: boolean` | — | `shared/types.ts:186` |
| `error` | `?: string` | — | `shared/types.ts:187` |

### `shared/types.ArchiveInventoryResponse` — interface — `shared/types.ts:190-192`

| field | type | default | at |
|---|---|---|---|
| `rows` | `ArchiveRow[] → shared/types.ArchiveRow` | — | `shared/types.ts:191` |

### `shared/types.StorageTreeNode` — interface — `shared/types.ts:203-210`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `shared/types.ts:204` |
| `path` | `string` | — | `shared/types.ts:205` |
| `sizeBytes` | `number` | — | `shared/types.ts:206` |
| `classification` | `StorageClassification → shared/types.StorageClassification` | — | `shared/types.ts:207` |
| `location` | `StorageLocation → shared/types.StorageLocation` | — | `shared/types.ts:208` |
| `children` | `?: StorageTreeNode[] → shared/types.StorageTreeNode` | — | `shared/types.ts:209` |

### `shared/types.StorageTreeSizes` — interface — `shared/types.ts:212-218`

| field | type | default | at |
|---|---|---|---|
| `localTotal` | `number` | — | `shared/types.ts:213` |
| `heavyTotal` | `number` | — | `shared/types.ts:214` |
| `lightTotal` | `number` | — | `shared/types.ts:215` |
| `heldTotal` | `number` | — | `shared/types.ts:216` |
| `archivedTotal` | `number` | — | `shared/types.ts:217` |

### `shared/types.StorageTreePaths` — interface — `shared/types.ts:220-224`

| field | type | default | at |
|---|---|---|---|
| `local` | `string` | — | `shared/types.ts:221` |
| `holding` | `string \| null` | — | `shared/types.ts:222` |
| `published` | `string \| null` | — | `shared/types.ts:223` |

### `shared/types.StorageTreeResponse` — interface — `shared/types.ts:226-234`

| field | type | default | at |
|---|---|---|---|
| `state` | `StorageState → shared/types.StorageState` | — | `shared/types.ts:227` |
| `nodes` | `StorageTreeNode[] → shared/types.StorageTreeNode` | — | `shared/types.ts:228` |
| `sizes` | `StorageTreeSizes → shared/types.StorageTreeSizes` | — | `shared/types.ts:229` |
| `paths` | `StorageTreePaths → shared/types.StorageTreePaths` | — | `shared/types.ts:230` |
| `ssdMounted` | `boolean` | — | `shared/types.ts:231` |
| `degraded` | `?: boolean` | — | `shared/types.ts:232` |
| `error` | `?: string` | — | `shared/types.ts:233` |

### `shared/types.StorageMutationResponse` — interface — `shared/types.ts:242-246`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:243` |
| `error` | `?: string` | — | `shared/types.ts:244` |
| `newState` | `?: StorageState → shared/types.StorageState` | — | `shared/types.ts:245` |

### `shared/types.StorageActivityEntry` — interface — `shared/types.ts:253-258`

| field | type | default | at |
|---|---|---|---|
| `projectCode` | `string` | — | `shared/types.ts:254` |
| `action` | `StorageActivityAction → shared/types.StorageActivityAction` | — | `shared/types.ts:255` |
| `sizeBytes` | `number` | — | `shared/types.ts:256` |
| `timestamp` | `string` | — | `shared/types.ts:257` |

### `shared/types.StorageActivityResponse` — interface — `shared/types.ts:260-264`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:261` |
| `entries` | `StorageActivityEntry[] → shared/types.StorageActivityEntry` | — | `shared/types.ts:262` |
| `error` | `?: string` | — | `shared/types.ts:263` |

### `shared/types.HoldOperationResult` — interface — `shared/types.ts:267-273`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:268` |
| `message` | `string` | — | `shared/types.ts:269` |
| `holdingPath` | `?: string` | — | `shared/types.ts:270` |
| `verification` | `?: HoldVerification → shared/types.HoldVerification` | — | `shared/types.ts:271` |
| `error` | `?: string` | — | `shared/types.ts:272` |

### `shared/types.RenameRequest` — interface — `shared/types.ts:275-282`

| field | type | default | at |
|---|---|---|---|
| `destination` | `?: 'recordings' \| 'b-roll'` | — | `shared/types.ts:276` |
| `originalPath` | `string` | — | `shared/types.ts:277` |
| `chapter` | `string` | — | `shared/types.ts:278` |
| `sequence` | `string \| null` | — | `shared/types.ts:279` |
| `name` | `string` | — | `shared/types.ts:280` |
| `tags` | `string[]` | — | `shared/types.ts:281` |

### `shared/types.RenameResponse` — interface — `shared/types.ts:284-291`

| field | type | default | at | note |
|---|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:285` |  |
| `oldPath` | `string` | — | `shared/types.ts:286` |  |
| `newPath` | `string` | — | `shared/types.ts:287` |  |
| `error` | `?: string` | — | `shared/types.ts:288` |  |
| `aspect` | `?: AspectCheck['status'] \| 'pending' → shared/types.AspectCheck` | — | `shared/types.ts:290` | Aspect check for a promoted recording: its result, or 'pending' when it still runs on the promoted file |

### `shared/types.SuggestedNaming` — interface — `shared/types.ts:297-302`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/types.ts:298` |
| `sequence` | `string` | — | `shared/types.ts:299` |
| `name` | `string` | — | `shared/types.ts:300` |
| `existingFiles` | `string[]` | — | `shared/types.ts:301` |

### `shared/types.ProjectInfo` — interface — `shared/types.ts:305-310`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `shared/types.ts:306` |
| `path` | `string` | — | `shared/types.ts:307` |
| `fileCount` | `number` | — | `shared/types.ts:308` |
| `lastModified` | `string` | — | `shared/types.ts:309` |

### `shared/types.TranscriptSyncStatus` — interface — `shared/types.ts:360-364`

| field | type | default | at |
|---|---|---|---|
| `matched` | `number` | — | `shared/types.ts:361` |
| `missingTranscripts` | `string[]` | — | `shared/types.ts:362` |
| `orphanedTranscripts` | `string[]` | — | `shared/types.ts:363` |

### `shared/types.TranscriptSyncResponse` — interface — `shared/types.ts:367-374`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:368` |
| `matched` | `string[]` | — | `shared/types.ts:369` |
| `missingTranscripts` | `string[]` | — | `shared/types.ts:370` |
| `orphanedTranscripts` | `string[]` | — | `shared/types.ts:371` |
| `recordingsDir` | `?: string` | — | `shared/types.ts:372` |
| `recordingFilenames` | `?: Record<string, string>` | — | `shared/types.ts:373` |

### `shared/types.ProjectStats` — interface — `shared/types.ts:376-422`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `shared/types.ts:377` |
| `path` | `string` | — | `shared/types.ts:378` |
| `priority` | `ProjectPriority → shared/types.ProjectPriority` | — | `shared/types.ts:381` |
| `totalFiles` | `number` | — | `shared/types.ts:384` |
| `chapterCount` | `number` | — | `shared/types.ts:387` |
| `transcriptCount` | `number` | — | `shared/types.ts:390` |
| `transcriptPercent` | `number` | — | `shared/types.ts:391` |
| `transcriptSync` | `{ matched: number; missingCount: number; orphanedCount: number; }` | — | `shared/types.ts:392` |
| `stage` | `ProjectStage → shared/types.ProjectStage` | — | `shared/types.ts:399` |
| `createdAt` | `string \| null` | — | `shared/types.ts:402` |
| `lastModified` | `string \| null` | — | `shared/types.ts:403` |
| `totalDuration` | `number \| null` | — | `shared/types.ts:404` |
| `imageCount` | `number` | — | `shared/types.ts:405` |
| `thumbCount` | `number` | — | `shared/types.ts:406` |
| `hasInbox` | `boolean` | — | `shared/types.ts:409` |
| `hasAssets` | `boolean` | — | `shared/types.ts:410` |
| `hasChapters` | `boolean` | — | `shared/types.ts:411` |
| `ships` | `ProjectShips → shared/types.ProjectShips` | — | `shared/types.ts:415` |
| `shipsDeclared` | `boolean` | — | `shared/types.ts:416` |
| `inboxCount` | `number` | — | `shared/types.ts:417` |
| `chapterVideoCount` | `number` | — | `shared/types.ts:418` |
| `hasFinal` | `boolean` | — | `shared/types.ts:421` |

### `shared/types.ProjectStats.transcriptSync` — type — `shared/types.ts:392-396`

| field | type | default | at |
|---|---|---|---|
| `matched` | `number` | — | `shared/types.ts:393` |
| `missingCount` | `number` | — | `shared/types.ts:394` |
| `orphanedCount` | `number` | — | `shared/types.ts:395` |

### `shared/types.RecordingFile` — interface — `shared/types.ts:425-442`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:426` |
| `path` | `string` | — | `shared/types.ts:427` |
| `size` | `number` | — | `shared/types.ts:428` |
| `timestamp` | `string` | — | `shared/types.ts:429` |
| `duration` | `?: number` | — | `shared/types.ts:430` |
| `chapter` | `string` | — | `shared/types.ts:431` |
| `sequence` | `string` | — | `shared/types.ts:432` |
| `name` | `string` | — | `shared/types.ts:433` |
| `tags` | `string[]` | — | `shared/types.ts:434` |
| `folder` | `'recordings'` | — | `shared/types.ts:435` |
| `isSafe` | `boolean` | — | `shared/types.ts:436` |
| `isParked` | `boolean` | — | `shared/types.ts:437` |
| `annotation` | `?: string` | — | `shared/types.ts:438` |
| `aspectWarning` | `?: AspectCheck → shared/types.AspectCheck` | — | `shared/types.ts:439` |
| `soundHoles` | `?: SoundHoleCheck → shared/types.SoundHoleCheck` | — | `shared/types.ts:440` |
| `isPlaceholder` | `?: boolean` | — | `shared/types.ts:441` |

### `shared/types.ImageInfo` — interface — `shared/types.ts:445-453`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `shared/types.ts:446` |
| `filename` | `string` | — | `shared/types.ts:447` |
| `size` | `number` | — | `shared/types.ts:448` |
| `timestamp` | `string` | — | `shared/types.ts:449` |
| `hash` | `string` | — | `shared/types.ts:450` |
| `isDuplicate` | `?: boolean` | — | `shared/types.ts:451` |
| `duplicateOf` | `?: string` | — | `shared/types.ts:452` |

### `shared/types.ImageAsset` — interface — `shared/types.ts:456-467`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `shared/types.ts:457` |
| `filename` | `string` | — | `shared/types.ts:458` |
| `size` | `number` | — | `shared/types.ts:459` |
| `timestamp` | `string` | — | `shared/types.ts:460` |
| `chapter` | `string` | — | `shared/types.ts:461` |
| `sequence` | `string` | — | `shared/types.ts:462` |
| `imageOrder` | `string` | — | `shared/types.ts:463` |
| `variant` | `string \| null` | — | `shared/types.ts:464` |
| `label` | `string` | — | `shared/types.ts:465` |
| `type` | `?: 'image'` | — | `shared/types.ts:466` |

### `shared/types.AssignImageRequest` — interface — `shared/types.ts:470-477`

| field | type | default | at |
|---|---|---|---|
| `sourcePath` | `string` | — | `shared/types.ts:471` |
| `chapter` | `string` | — | `shared/types.ts:472` |
| `sequence` | `string` | — | `shared/types.ts:473` |
| `imageOrder` | `string` | — | `shared/types.ts:474` |
| `variant` | `string \| null` | — | `shared/types.ts:475` |
| `label` | `string` | — | `shared/types.ts:476` |

### `shared/types.AssignImageResponse` — interface — `shared/types.ts:480-485`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:481` |
| `oldPath` | `string` | — | `shared/types.ts:482` |
| `newPath` | `string` | — | `shared/types.ts:483` |
| `error` | `?: string` | — | `shared/types.ts:484` |

### `shared/types.NextImageOrderResponse` — interface — `shared/types.ts:488-493`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/types.ts:489` |
| `sequence` | `string` | — | `shared/types.ts:490` |
| `nextImageOrder` | `string` | — | `shared/types.ts:491` |
| `existingCount` | `number` | — | `shared/types.ts:492` |

### `shared/types.PromptAsset` — interface — `shared/types.ts:496-509`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `shared/types.ts:497` |
| `filename` | `string` | — | `shared/types.ts:498` |
| `size` | `number` | — | `shared/types.ts:499` |
| `timestamp` | `string` | — | `shared/types.ts:500` |
| `chapter` | `string` | — | `shared/types.ts:501` |
| `sequence` | `string` | — | `shared/types.ts:502` |
| `imageOrder` | `string` | — | `shared/types.ts:503` |
| `variant` | `string \| null` | — | `shared/types.ts:504` |
| `label` | `string` | — | `shared/types.ts:505` |
| `type` | `'prompt'` | — | `shared/types.ts:506` |
| `content` | `?: string` | — | `shared/types.ts:507` |
| `contentPreview` | `?: string` | — | `shared/types.ts:508` |

### `shared/types.SavePromptRequest` — interface — `shared/types.ts:512-519`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/types.ts:513` |
| `sequence` | `string` | — | `shared/types.ts:514` |
| `imageOrder` | `string` | — | `shared/types.ts:515` |
| `variant` | `string \| null` | — | `shared/types.ts:516` |
| `label` | `string` | — | `shared/types.ts:517` |
| `content` | `string` | — | `shared/types.ts:518` |

### `shared/types.SavePromptResponse` — interface — `shared/types.ts:522-529`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:523` |
| `path` | `string` | — | `shared/types.ts:524` |
| `filename` | `string` | — | `shared/types.ts:525` |
| `created` | `boolean` | — | `shared/types.ts:526` |
| `deleted` | `?: boolean` | — | `shared/types.ts:527` |
| `error` | `?: string` | — | `shared/types.ts:528` |

### `shared/types.LoadPromptResponse` — interface — `shared/types.ts:532-540`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:533` |
| `content` | `string` | — | `shared/types.ts:534` |
| `chapter` | `string` | — | `shared/types.ts:535` |
| `sequence` | `string` | — | `shared/types.ts:536` |
| `imageOrder` | `string` | — | `shared/types.ts:537` |
| `variant` | `string \| null` | — | `shared/types.ts:538` |
| `label` | `string` | — | `shared/types.ts:539` |

### `shared/types.ServerToClientEvents` — interface — `shared/types.ts:543-578`

| field | type | default | at |
|---|---|---|---|
| `file:new` | `(file: FileInfo) => void → shared/types.FileInfo` | — | `shared/types.ts:544` |
| `file:deleted` | `(data: { path: string }) => void` | — | `shared/types.ts:545` |
| `file:aspect` | `(data: { path: string; aspectCheck: AspectCheck }) => void → shared/types.AspectCheck` | — | `shared/types.ts:546` |
| `file:sound-holes` | `(data: { path: string; soundHoles: SoundHoleCheck }) => void → shared/types.SoundHoleCheck` | — | `shared/types.ts:547` |
| `file:renamed` | `(data: { oldPath: string; newPath: string }) => void` | — | `shared/types.ts:548` |
| `file:error` | `(data: { path: string; error: string }) => void` | — | `shared/types.ts:549` |
| `thumbs:changed` | `() => void` | — | `shared/types.ts:551` |
| `thumbs:zip-added` | `() => void` | — | `shared/types.ts:552` |
| `assets:incoming-changed` | `() => void` | — | `shared/types.ts:553` |
| `assets:assigned-changed` | `() => void` | — | `shared/types.ts:554` |
| `recordings:changed` | `() => void` | — | `shared/types.ts:555` |
| `projects:changed` | `() => void` | — | `shared/types.ts:556` |
| `inbox:changed` | `() => void` | — | `shared/types.ts:557` |
| `transcripts:changed` | `() => void` | — | `shared/types.ts:558` |
| `sets:changed` | `() => void` | — | `shared/types.ts:559` |
| `miccheck:started` | `(data: { sessionId: string }) => void` | — | `shared/types.ts:561` |
| `miccheck:tick` | `(data: { sessionId: string; tick: MicCheckTick }) => void → shared/types.MicCheckTick` | — | `shared/types.ts:562` |
| `miccheck:finished` | `(data: { sessionId: string }) => void` | — | `shared/types.ts:563` |
| `transcription:queued` | `(job: { jobId: string; videoPath: string; position: number }) => void` | — | `shared/types.ts:565` |
| `transcription:started` | `(job: { jobId: string; videoPath: string }) => void` | — | `shared/types.ts:566` |
| `transcription:progress` | `(data: { jobId: string; text: string }) => void` | — | `shared/types.ts:567` |
| `transcription:complete` | `(job: { jobId: string; videoPath: string; transcriptPath: string; health?: TranscriptHealth; // B584 }) => void → shared/types.TranscriptHealth` | — | `shared/types.ts:568` |
| `transcription:error` | `(job: { jobId: string; videoPath: string; error: string }) => void` | — | `shared/types.ts:574` |
| `context:changed` | `(data: OpenContextState) => void → shared/contextSchemas.OpenContextState` | — | `shared/types.ts:577` |

### `shared/types.ClientToServerEvents` — interface — `shared/types.ts:590-592`

*No annotated fields found — this shape declares its fields elsewhere.*

### `shared/types.TranscriptionJob` — interface — `shared/types.ts:598-616`

| field | type | default | at | note |
|---|---|---|---|---|
| `jobId` | `string` | — | `shared/types.ts:599` |  |
| `videoPath` | `string` | — | `shared/types.ts:600` |  |
| `videoFilename` | `string` | — | `shared/types.ts:601` |  |
| `status` | `TranscriptionStatus → shared/types.TranscriptionStatus` | — | `shared/types.ts:602` |  |
| `duration` | `?: number` | — | `shared/types.ts:603` |  |
| `size` | `?: number` | — | `shared/types.ts:604` |  |
| `queuedAt` | `?: string` | — | `shared/types.ts:605` |  |
| `startedAt` | `?: string` | — | `shared/types.ts:606` |  |
| `completedAt` | `?: string` | — | `shared/types.ts:607` |  |
| `error` | `?: string` | — | `shared/types.ts:608` |  |
| `streamedText` | `?: string` | — | `shared/types.ts:609` |  |
| `force` | `?: boolean` | — | `shared/types.ts:610` |  |
| `health` | `?: TranscriptHealth → shared/types.TranscriptHealth` | — | `shared/types.ts:611` |  |
| `flitools` | `?: FlitoolsJobRef → shared/types.FlitoolsJobRef` | — | `shared/types.ts:613` | The FliTools job behind an active FliHub job, as last seen (cancel: only a QUEUED edit-grade one can go). |
| `cancelled` | `?: boolean` | — | `shared/types.ts:615` | Cancelled by a person (FliHub queue, or queued in FliTools): it ends as status 'error' with this set. |

### `shared/types.FlitoolsJobRef` — interface — `shared/types.ts:619-623`

A FliTools job as FliHub last saw it.

| field | type | default | at |
|---|---|---|---|
| `jobId` | `string` | — | `shared/types.ts:620` |
| `status` | `'queued' \| 'running' \| 'done' \| 'failed'` | — | `shared/types.ts:621` |
| `phase` | `?: string` | — | `shared/types.ts:622` |

### `shared/types.Pass2JobView` — interface — `shared/types.ts:626-632`

FliTools' background edit-grade pass 2 for a take FliHub transcribed, as FliHub last saw it.

| field | type | default | at | note |
|---|---|---|---|---|
| `jobId` | `string` | — | `shared/types.ts:627` |  |
| `status` | `'queued' \| 'running' \| 'unknown'` | — | `shared/types.ts:629` | 'unknown' = FliHub has not asked FliTools yet (a watch saved by an older FliHub). |
| `phase` | `?: string` | — | `shared/types.ts:630` |  |
| `videoFilename` | `string` | — | `shared/types.ts:631` |  |

### `shared/types.TranscriptionCancelResponse` — interface — `shared/types.ts:635-643`

POST /api/transcriptions/cancel — what happened, never a silent no-op.

| field | type | default | at | note |
|---|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:636` |  |
| `cancelled` | `boolean` | — | `shared/types.ts:637` |  |
| `where` | `?: 'flihub-queue' \| 'flitools'` | — | `shared/types.ts:639` | flihub-queue = removed before FliTools got it; flitools = FliTools cancelled its queued job. |
| `reason` | `?: string` | — | `shared/types.ts:641` | On a refusal: why (FliTools' own reason when it refused). |
| `message` | `?: string` | — | `shared/types.ts:642` |  |

### `shared/types.TranscriptHealth` — interface — `shared/types.ts:647-656`

| field | type | default | at |
|---|---|---|---|
| `suspect` | `boolean` | — | `shared/types.ts:648` |
| `reasons` | `string[]` | — | `shared/types.ts:649` |
| `retried` | `?: boolean` | — | `shared/types.ts:650` |
| `wordsBackInTime` | `?: Array<{ start: number; end: number; words: number }>` | — | `shared/types.ts:653` |
| `overlapRepaired` | `?: Array<{ start: number; end: number; words: number; text: string }>` | — | `shared/types.ts:655` |

### `shared/types.TranscriptionsResponse` — interface — `shared/types.ts:659-665`

| field | type | default | at | note |
|---|---|---|---|---|
| `active` | `TranscriptionJob \| null → shared/types.TranscriptionJob` | — | `shared/types.ts:660` |  |
| `queue` | `TranscriptionJob[] → shared/types.TranscriptionJob` | — | `shared/types.ts:661` |  |
| `recent` | `TranscriptionJob[] → shared/types.TranscriptionJob` | — | `shared/types.ts:662` |  |
| `pass2` | `?: Pass2JobView[] → shared/types.Pass2JobView` | — | `shared/types.ts:664` | FliTools pass-2 (edit-grade) jobs FliHub is watching, queued or running. |

### `shared/types.TranscriptionStatusResponse` — interface — `shared/types.ts:668-679`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:669` |
| `status` | `TranscriptionStatus → shared/types.TranscriptionStatus` | — | `shared/types.ts:670` |
| `transcriptPath` | `?: string` | — | `shared/types.ts:671` |
| `health` | `?: TranscriptHealth → shared/types.TranscriptHealth` | — | `shared/types.ts:672` |
| `pass` | `?: 1 \| 2` | — | `shared/types.ts:675` |
| `engine` | `?: string` | — | `shared/types.ts:676` |
| `createdAt` | `?: string` | — | `shared/types.ts:677` |
| `pass2Pending` | `?: boolean` | — | `shared/types.ts:678` |

### `shared/types.TranscriptContentResponse` — interface — `shared/types.ts:682-685`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:683` |
| `content` | `string` | — | `shared/types.ts:684` |

### `shared/types.FileContentResponse` — interface — `shared/types.ts:688-694`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:689` |
| `filename` | `string` | — | `shared/types.ts:690` |
| `content` | `string` | — | `shared/types.ts:691` |
| `mimeType` | `string` | — | `shared/types.ts:692` |
| `error` | `?: string` | — | `shared/types.ts:693` |

### `shared/types.FinalVideoInfo` — interface — `shared/types.ts:699-705`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `shared/types.ts:700` |
| `filename` | `string` | — | `shared/types.ts:701` |
| `size` | `number` | — | `shared/types.ts:702` |
| `version` | `?: number` | — | `shared/types.ts:703` |
| `location` | `FinalMediaLocation → shared/types.FinalMediaLocation` | — | `shared/types.ts:704` |

### `shared/types.FinalSrtInfo` — interface — `shared/types.ts:707-712`

| field | type | default | at |
|---|---|---|---|
| `path` | `string` | — | `shared/types.ts:708` |
| `filename` | `string` | — | `shared/types.ts:709` |
| `size` | `number` | — | `shared/types.ts:710` |
| `location` | `FinalMediaLocation → shared/types.FinalMediaLocation` | — | `shared/types.ts:711` |

### `shared/types.AdditionalSegment` — interface — `shared/types.ts:714-718`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:715` |
| `size` | `number` | — | `shared/types.ts:716` |
| `hasSrt` | `boolean` | — | `shared/types.ts:717` |

### `shared/types.FinalMediaResponse` — interface — `shared/types.ts:720-725`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:721` |
| `video` | `?: FinalVideoInfo → shared/types.FinalVideoInfo` | — | `shared/types.ts:722` |
| `srt` | `?: FinalSrtInfo → shared/types.FinalSrtInfo` | — | `shared/types.ts:723` |
| `additionalSegments` | `?: AdditionalSegment[] → shared/types.AdditionalSegment` | — | `shared/types.ts:724` |

### `shared/types.ChapterMatchCandidate` — interface — `shared/types.ts:731-737`

| field | type | default | at |
|---|---|---|---|
| `timestamp` | `string` | — | `shared/types.ts:732` |
| `timestampSeconds` | `number` | — | `shared/types.ts:733` |
| `confidence` | `number` | — | `shared/types.ts:734` |
| `matchedText` | `string` | — | `shared/types.ts:735` |
| `matchMethod` | `'phrase' \| 'partial' \| 'keyword'` | — | `shared/types.ts:736` |

### `shared/types.ChapterMatch` — interface — `shared/types.ts:739-752`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `shared/types.ts:740` |
| `name` | `string` | — | `shared/types.ts:741` |
| `displayName` | `string` | — | `shared/types.ts:742` |
| `timestamp` | `?: string` | — | `shared/types.ts:743` |
| `timestampSeconds` | `?: number` | — | `shared/types.ts:744` |
| `confidence` | `number` | — | `shared/types.ts:745` |
| `status` | `ChapterMatchStatus → shared/types.ChapterMatchStatus` | — | `shared/types.ts:746` |
| `matchedText` | `?: string` | — | `shared/types.ts:748` |
| `transcriptSnippet` | `?: string` | — | `shared/types.ts:749` |
| `alternatives` | `?: ChapterMatchCandidate[] → shared/types.ChapterMatchCandidate` | — | `shared/types.ts:750` |
| `matchReason` | `?: string` | — | `shared/types.ts:751` |

### `shared/types.ChaptersResponse` — interface — `shared/types.ts:754-765`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:755` |
| `chapters` | `ChapterMatch[] → shared/types.ChapterMatch` | — | `shared/types.ts:756` |
| `formatted` | `string` | — | `shared/types.ts:757` |
| `error` | `?: string` | — | `shared/types.ts:758` |
| `stats` | `?: { elapsedMs: number; // Time taken in milliseconds srtSegments: number; // Number of SRT segments parsed chaptersFound: number; // Chapters…` | — | `shared/types.ts:759` |

### `shared/types.ChaptersResponse.stats` — type — `shared/types.ts:759-764`

| field | type | default | at |
|---|---|---|---|
| `elapsedMs` | `number` | — | `shared/types.ts:760` |
| `srtSegments` | `number` | — | `shared/types.ts:761` |
| `chaptersFound` | `number` | — | `shared/types.ts:762` |
| `chaptersTotal` | `number` | — | `shared/types.ts:763` |

### `shared/types.ChapterVerifyRequest` — interface — `shared/types.ts:770-782`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `shared/types.ts:771` |
| `name` | `string` | — | `shared/types.ts:772` |
| `transcriptSnippet` | `string` | — | `shared/types.ts:773` |
| `currentMatch` | `?: { // Current algorithmic match (if any) timestamp: string; confidence: number; matchedText: string; }` | — | `shared/types.ts:774` |
| `alternatives` | `?: ChapterMatchCandidate[] → shared/types.ChapterMatchCandidate` | — | `shared/types.ts:780` |
| `userHint` | `?: string` | — | `shared/types.ts:781` |

### `shared/types.ChapterVerifyRequest.currentMatch` — type — `shared/types.ts:774-779`

| field | type | default | at |
|---|---|---|---|
| `timestamp` | `string` | — | `shared/types.ts:776` |
| `confidence` | `number` | — | `shared/types.ts:777` |
| `matchedText` | `string` | — | `shared/types.ts:778` |

### `shared/types.ChapterVerifyResponse` — interface — `shared/types.ts:785-797`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:786` |
| `chapter` | `number` | — | `shared/types.ts:787` |
| `name` | `string` | — | `shared/types.ts:788` |
| `recommendation` | `{ action: 'use_current' \| 'use_alternative' \| 'manual_timestamp' \| 'skip'; timestamp?: string; // Recommended timestamp timestampSeconds?: …` | — | `shared/types.ts:789` |
| `error` | `?: string` | — | `shared/types.ts:796` |

### `shared/types.ChapterVerifyResponse.recommendation` — type — `shared/types.ts:789-795`

| field | type | default | at |
|---|---|---|---|
| `action` | `'use_current' \| 'use_alternative' \| 'manual_timestamp' \| 'skip'` | — | `shared/types.ts:790` |
| `timestamp` | `?: string` | — | `shared/types.ts:791` |
| `timestampSeconds` | `?: number` | — | `shared/types.ts:792` |
| `confidence` | `number` | — | `shared/types.ts:793` |
| `reasoning` | `string` | — | `shared/types.ts:794` |

### `shared/types.ChapterOverride` — interface — `shared/types.ts:800-808`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `shared/types.ts:801` |
| `name` | `string` | — | `shared/types.ts:802` |
| `action` | `'override' \| 'skip'` | — | `shared/types.ts:803` |
| `timestamp` | `?: string` | — | `shared/types.ts:804` |
| `timestampSeconds` | `?: number` | — | `shared/types.ts:805` |
| `reason` | `?: string` | — | `shared/types.ts:806` |
| `createdAt` | `string` | — | `shared/types.ts:807` |

### `shared/types.SetChapterOverrideRequest` — interface — `shared/types.ts:811-817`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `shared/types.ts:812` |
| `name` | `string` | — | `shared/types.ts:813` |
| `action` | `'override' \| 'skip'` | — | `shared/types.ts:814` |
| `timestamp` | `?: string` | — | `shared/types.ts:815` |
| `reason` | `?: string` | — | `shared/types.ts:816` |

### `shared/types.SetChapterOverrideResponse` — interface — `shared/types.ts:820-824`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:821` |
| `override` | `ChapterOverride → shared/types.ChapterOverride` | — | `shared/types.ts:822` |
| `error` | `?: string` | — | `shared/types.ts:823` |

### `shared/types.ChapterRecordingConfig` — interface — `shared/types.ts:827-832`

| field | type | default | at |
|---|---|---|---|
| `slideDuration` | `number` | — | `shared/types.ts:828` |
| `resolution` | `'720p' \| '1080p'` | — | `shared/types.ts:829` |
| `autoGenerate` | `boolean` | — | `shared/types.ts:830` |
| `includeTitleSlides` | `?: boolean` | — | `shared/types.ts:831` |

### `shared/types.ChapterRecordingRequest` — interface — `shared/types.ts:835-839`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `?: string` | — | `shared/types.ts:836` |
| `slideDuration` | `?: number` | — | `shared/types.ts:837` |
| `resolution` | `?: string` | — | `shared/types.ts:838` |

### `shared/types.ChapterRecordingResponse` — interface — `shared/types.ts:842-847`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:843` |
| `generated` | `string[]` | — | `shared/types.ts:844` |
| `errors` | `?: string[]` | — | `shared/types.ts:845` |
| `error` | `?: string` | — | `shared/types.ts:846` |

### `shared/types.ChapterGenerationProgress` — interface — `shared/types.ts:850-855`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/types.ts:851` |
| `status` | `'pending' \| 'generating' \| 'complete' \| 'error'` | — | `shared/types.ts:852` |
| `outputFile` | `?: string` | — | `shared/types.ts:853` |
| `error` | `?: string` | — | `shared/types.ts:854` |

### `shared/types.QueryProjectSummary` — interface — `shared/types.ts:862-883`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `shared/types.ts:863` |
| `brand` | `string` | — | `shared/types.ts:864` |
| `path` | `string` | — | `shared/types.ts:865` |
| `stage` | `ProjectStage → shared/types.ProjectStage` | — | `shared/types.ts:866` |
| `priority` | `ProjectPriority → shared/types.ProjectPriority` | — | `shared/types.ts:867` |
| `stats` | `{ recordings: number; chapters: number; transcriptPercent: number; images: number; thumbs: number; }` | — | `shared/types.ts:868` |
| `lastModified` | `string \| null` | — | `shared/types.ts:875` |
| `hasInbox` | `boolean` | — | `shared/types.ts:877` |
| `hasAssets` | `boolean` | — | `shared/types.ts:878` |
| `hasChapters` | `boolean` | — | `shared/types.ts:879` |
| `ships` | `ProjectShips → shared/types.ProjectShips` | — | `shared/types.ts:881` |
| `shipsDeclared` | `boolean` | — | `shared/types.ts:882` |

### `shared/types.QueryProjectSummary.stats` — type — `shared/types.ts:868-874`

| field | type | default | at |
|---|---|---|---|
| `recordings` | `number` | — | `shared/types.ts:869` |
| `chapters` | `number` | — | `shared/types.ts:870` |
| `transcriptPercent` | `number` | — | `shared/types.ts:871` |
| `images` | `number` | — | `shared/types.ts:872` |
| `thumbs` | `number` | — | `shared/types.ts:873` |

### `shared/types.QueryProjectDetail` — interface — `shared/types.ts:886-913`

| field | type | default | at |
|---|---|---|---|
| `code` | `string` | — | `shared/types.ts:887` |
| `path` | `string` | — | `shared/types.ts:888` |
| `title` | `?: string` | — | `shared/types.ts:889` |
| `ships` | `?: ProjectShips → shared/types.ProjectShips` | — | `shared/types.ts:890` |
| `shipsDeclared` | `?: boolean` | — | `shared/types.ts:891` |
| `stage` | `ProjectStage → shared/types.ProjectStage` | — | `shared/types.ts:892` |
| `priority` | `ProjectPriority → shared/types.ProjectPriority` | — | `shared/types.ts:893` |
| `stats` | `{ recordings: number; chapters: number; transcripts: { matched: number; missing: number; orphaned: number; }; images: number; thumbs: numbe…` | — | `shared/types.ts:895` |
| `finalMedia` | `{ video?: { filename: string; size: number }; srt?: { filename: string }; } \| null` | — | `shared/types.ts:907` |
| `createdAt` | `string \| null` | — | `shared/types.ts:911` |
| `lastModified` | `string \| null` | — | `shared/types.ts:912` |

### `shared/types.QueryProjectDetail.stats` — type — `shared/types.ts:895-906`

| field | type | default | at |
|---|---|---|---|
| `recordings` | `number` | — | `shared/types.ts:896` |
| `chapters` | `number` | — | `shared/types.ts:897` |
| `transcripts` | `{ matched: number; missing: number; orphaned: number; }` | — | `shared/types.ts:898` |
| `images` | `number` | — | `shared/types.ts:903` |
| `thumbs` | `number` | — | `shared/types.ts:904` |
| `totalDuration` | `number \| null` | — | `shared/types.ts:905` |

### `shared/types.QueryProjectDetail.stats.transcripts` — type — `shared/types.ts:898-902`

| field | type | default | at |
|---|---|---|---|
| `matched` | `number` | — | `shared/types.ts:899` |
| `missing` | `number` | — | `shared/types.ts:900` |
| `orphaned` | `number` | — | `shared/types.ts:901` |

### `shared/types.QueryRecording` — interface — `shared/types.ts:916-929`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:917` |
| `chapter` | `string` | — | `shared/types.ts:918` |
| `sequence` | `string` | — | `shared/types.ts:919` |
| `name` | `string` | — | `shared/types.ts:920` |
| `tags` | `string[]` | — | `shared/types.ts:921` |
| `folder` | `'recordings'` | — | `shared/types.ts:922` |
| `isSafe` | `boolean` | — | `shared/types.ts:923` |
| `isParked` | `boolean` | — | `shared/types.ts:924` |
| `annotation` | `?: string` | — | `shared/types.ts:925` |
| `size` | `number` | — | `shared/types.ts:926` |
| `duration` | `number \| null` | — | `shared/types.ts:927` |
| `hasTranscript` | `boolean` | — | `shared/types.ts:928` |

### `shared/types.QueryTranscript` — interface — `shared/types.ts:932-940`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:933` |
| `chapter` | `string` | — | `shared/types.ts:934` |
| `sequence` | `string` | — | `shared/types.ts:935` |
| `name` | `string` | — | `shared/types.ts:936` |
| `size` | `number` | — | `shared/types.ts:937` |
| `preview` | `?: string` | — | `shared/types.ts:938` |
| `content` | `?: string` | — | `shared/types.ts:939` |

### `shared/types.QueryChapter` — interface — `shared/types.ts:943-952`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `number` | — | `shared/types.ts:944` |
| `name` | `string` | — | `shared/types.ts:945` |
| `displayName` | `string` | — | `shared/types.ts:946` |
| `title` | `?: string` | — | `shared/types.ts:947` |
| `timestamp` | `string \| null` | — | `shared/types.ts:948` |
| `timestampSeconds` | `number \| null` | — | `shared/types.ts:949` |
| `recordingCount` | `number` | — | `shared/types.ts:950` |
| `hasTranscript` | `boolean` | — | `shared/types.ts:951` |

### `shared/types.QueryImage` — interface — `shared/types.ts:955-963`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:956` |
| `chapter` | `string` | — | `shared/types.ts:957` |
| `sequence` | `string` | — | `shared/types.ts:958` |
| `imageOrder` | `string` | — | `shared/types.ts:959` |
| `variant` | `string \| null` | — | `shared/types.ts:960` |
| `label` | `string` | — | `shared/types.ts:961` |
| `size` | `number` | — | `shared/types.ts:962` |

### `shared/types.SafeResponse` — interface — `shared/types.ts:970-976`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:971` |
| `moved` | `?: string[]` | — | `shared/types.ts:972` |
| `count` | `?: number` | — | `shared/types.ts:973` |
| `errors` | `?: string[]` | — | `shared/types.ts:974` |
| `error` | `?: string` | — | `shared/types.ts:975` |

### `shared/types.RestoreResponse` — interface — `shared/types.ts:979-985`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:980` |
| `restored` | `?: string[]` | — | `shared/types.ts:981` |
| `count` | `?: number` | — | `shared/types.ts:982` |
| `errors` | `?: string[]` | — | `shared/types.ts:983` |
| `error` | `?: string` | — | `shared/types.ts:984` |

### `shared/types.ParkResponse` — interface — `shared/types.ts:988-994`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:989` |
| `parked` | `?: string[]` | — | `shared/types.ts:990` |
| `count` | `?: number` | — | `shared/types.ts:991` |
| `errors` | `?: string[]` | — | `shared/types.ts:992` |
| `error` | `?: string` | — | `shared/types.ts:993` |

### `shared/types.UnparkResponse` — interface — `shared/types.ts:997-1003`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:998` |
| `unparked` | `?: string[]` | — | `shared/types.ts:999` |
| `count` | `?: number` | — | `shared/types.ts:1000` |
| `errors` | `?: string[]` | — | `shared/types.ts:1001` |
| `error` | `?: string` | — | `shared/types.ts:1002` |

### `shared/types.RenameChapterResponse` — interface — `shared/types.ts:1006-1010`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1007` |
| `renamedFiles` | `string[]` | — | `shared/types.ts:1008` |
| `error` | `?: string` | — | `shared/types.ts:1009` |

### `shared/types.QueueAllResponse` — interface — `shared/types.ts:1013-1022`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1014` |
| `scope` | `'project' \| 'chapter'` | — | `shared/types.ts:1015` |
| `chapter` | `string \| null` | — | `shared/types.ts:1016` |
| `queued` | `string[]` | — | `shared/types.ts:1017` |
| `skipped` | `string[]` | — | `shared/types.ts:1018` |
| `queuedCount` | `number` | — | `shared/types.ts:1019` |
| `skippedCount` | `number` | — | `shared/types.ts:1020` |
| `error` | `?: string` | — | `shared/types.ts:1021` |

### `shared/types.RecentRename` — interface — `shared/types.ts:1025-1031`

| field | type | default | at |
|---|---|---|---|
| `id` | `string` | — | `shared/types.ts:1026` |
| `originalName` | `string` | — | `shared/types.ts:1027` |
| `newName` | `string` | — | `shared/types.ts:1028` |
| `timestamp` | `number` | — | `shared/types.ts:1029` |
| `age` | `number` | — | `shared/types.ts:1030` |

### `shared/types.InboxFile` — interface — `shared/types.ts:1034-1038`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:1035` |
| `size` | `number` | — | `shared/types.ts:1036` |
| `modifiedAt` | `string` | — | `shared/types.ts:1037` |

### `shared/types.InboxSubfolder` — interface — `shared/types.ts:1041-1046`

| field | type | default | at |
|---|---|---|---|
| `name` | `string` | — | `shared/types.ts:1042` |
| `path` | `string` | — | `shared/types.ts:1043` |
| `fileCount` | `number` | — | `shared/types.ts:1044` |
| `files` | `InboxFile[] → shared/types.InboxFile` | — | `shared/types.ts:1045` |

### `shared/types.InboxResponse` — interface — `shared/types.ts:1049-1055`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1050` |
| `inbox` | `{ totalFiles: number; subfolders: InboxSubfolder[]; } → shared/types.InboxSubfolder` | — | `shared/types.ts:1051` |

### `shared/types.InboxResponse.inbox` — type — `shared/types.ts:1051-1054`

| field | type | default | at |
|---|---|---|---|
| `totalFiles` | `number` | — | `shared/types.ts:1052` |
| `subfolders` | `InboxSubfolder[] → shared/types.InboxSubfolder` | — | `shared/types.ts:1053` |

### `shared/types.ChapterRecordingStatusResponse` — interface — `shared/types.ts:1058-1067`

| field | type | default | at |
|---|---|---|---|
| `isGenerating` | `boolean` | — | `shared/types.ts:1059` |
| `chapters` | `Array<{ chapter: string; label: string; segmentCount: number; totalDuration: number; }>` | — | `shared/types.ts:1060` |
| `existing` | `string[]` | — | `shared/types.ts:1066` |

### `shared/types.EnvironmentResponse` — interface — `shared/types.ts:1070-1080`

| field | type | default | at |
|---|---|---|---|
| `platform` | `'win32' \| 'linux' \| 'darwin'` | — | `shared/types.ts:1071` |
| `isWSL` | `boolean` | — | `shared/types.ts:1072` |
| `pathFormat` | `'windows' \| 'linux'` | — | `shared/types.ts:1073` |
| `guidance` | `{ nativeFiles: string; // e.g., '/home/jan/...' or 'C:\\...' windowsFiles: string; // e.g., '/mnt/c/...' or 'C:\\...' wslFiles: string; // …` | — | `shared/types.ts:1074` |
| `machineRole` | `MachineRole → shared/types.MachineRole` | — | `shared/types.ts:1079` |

### `shared/types.EnvironmentResponse.guidance` — type — `shared/types.ts:1074-1078`

| field | type | default | at |
|---|---|---|---|
| `nativeFiles` | `string` | — | `shared/types.ts:1075` |
| `windowsFiles` | `string` | — | `shared/types.ts:1076` |
| `wslFiles` | `string` | — | `shared/types.ts:1077` |

### `shared/types.RecordingState` — interface — `shared/types.ts:1087-1095`

| field | type | default | at |
|---|---|---|---|
| `safe` | `?: boolean` | — | `shared/types.ts:1088` |
| `parked` | `?: boolean` | — | `shared/types.ts:1089` |
| `annotation` | `?: string` | — | `shared/types.ts:1090` |
| `stage` | `?: string` | — | `shared/types.ts:1091` |
| `aspectWarning` | `?: AspectCheck & { dismissedAt?: string } → shared/types.AspectCheck` | — | `shared/types.ts:1092` |
| `soundHoles` | `?: SoundHoleCheck → shared/types.SoundHoleCheck` | — | `shared/types.ts:1093` |
| `placeholder` | `?: boolean` | — | `shared/types.ts:1094` |

### `shared/types.ChapterState` — interface — `shared/types.ts:1098-1100`

| field | type | default | at |
|---|---|---|---|
| `title` | `?: string` | — | `shared/types.ts:1099` |

### `shared/types.ProjectState` — interface — `shared/types.ts:1124-1132`

| field | type | default | at |
|---|---|---|---|
| `version` | `1` | — | `shared/types.ts:1125` |
| `recordings` | `Record<string, RecordingState> → shared/types.RecordingState` | — | `shared/types.ts:1126` |
| `title` | `?: string` | — | `shared/types.ts:1127` |
| `chapters` | `?: Record<string, ChapterState> → shared/types.ChapterState` | — | `shared/types.ts:1128` |
| `ships` | `?: ProjectShips → shared/types.ProjectShips` | — | `shared/types.ts:1129` |
| `glingDictionary` | `?: string[]` | — | `shared/types.ts:1130` |
| `editManifest` | `?: EditManifest → shared/types.EditManifest` | — | `shared/types.ts:1131` |

### `shared/types.ProjectStateResponse` — interface — `shared/types.ts:1135-1139`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1136` |
| `state` | `ProjectState → shared/types.ProjectState` | — | `shared/types.ts:1137` |
| `error` | `?: string` | — | `shared/types.ts:1138` |

### `shared/types.UpdateProjectStateRequest` — interface — `shared/types.ts:1142-1144`

| field | type | default | at |
|---|---|---|---|
| `recordings` | `Record<string, RecordingState> → shared/types.RecordingState` | — | `shared/types.ts:1143` |

### `shared/types.EditManifestFile` — interface — `shared/types.ts:1151-1156`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:1152` |
| `sourceHash` | `string` | — | `shared/types.ts:1153` |
| `copiedAt` | `string` | — | `shared/types.ts:1154` |
| `sourceSize` | `number` | — | `shared/types.ts:1155` |

### `shared/types.EditFolderManifest` — interface — `shared/types.ts:1159-1162`

| field | type | default | at |
|---|---|---|---|
| `lastCopied` | `string \| null` | — | `shared/types.ts:1160` |
| `files` | `EditManifestFile[] → shared/types.EditManifestFile` | — | `shared/types.ts:1161` |

### `shared/types.EditManifest` — interface — `shared/types.ts:1165-1169`

| field | type | default | at |
|---|---|---|---|
| `edit-1st` | `EditFolderManifest → shared/types.EditFolderManifest` | — | `shared/types.ts:1166` |
| `edit-2nd` | `EditFolderManifest → shared/types.EditFolderManifest` | — | `shared/types.ts:1167` |
| `edit-final` | `EditFolderManifest → shared/types.EditFolderManifest` | — | `shared/types.ts:1168` |

### `shared/types.ManifestFileStatus` — interface — `shared/types.ts:1196-1201`

| field | type | default | at |
|---|---|---|---|
| `filename` | `string` | — | `shared/types.ts:1197` |
| `status` | `'present' \| 'missing' \| 'changed'` | — | `shared/types.ts:1198` |
| `sourceSize` | `?: number` | — | `shared/types.ts:1199` |
| `currentHash` | `?: string` | — | `shared/types.ts:1200` |

### `shared/types.ManifestStatusDetail` — interface — `shared/types.ts:1206-1214`

| field | type | default | at |
|---|---|---|---|
| `status` | `ManifestStatus → shared/types.ManifestStatus` | — | `shared/types.ts:1207` |
| `manifestedFiles` | `number` | — | `shared/types.ts:1208` |
| `presentFiles` | `number` | — | `shared/types.ts:1209` |
| `missingFiles` | `number` | — | `shared/types.ts:1210` |
| `changedFiles` | `number` | — | `shared/types.ts:1211` |
| `totalSize` | `number` | — | `shared/types.ts:1212` |
| `fileDetails` | `?: ManifestFileStatus[] → shared/types.ManifestFileStatus` | — | `shared/types.ts:1213` |

### `shared/types.ManifestStatusResponse` — interface — `shared/types.ts:1217-1222`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1218` |
| `folder` | `EditFolderKey → shared/types.EditFolderKey` | — | `shared/types.ts:1219` |
| `detail` | `ManifestStatusDetail → shared/types.ManifestStatusDetail` | — | `shared/types.ts:1220` |
| `error` | `?: string` | — | `shared/types.ts:1221` |

### `shared/types.CleanEditFolderResponse` — interface — `shared/types.ts:1225-1233`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1226` |
| `folder` | `EditFolderKey → shared/types.EditFolderKey` | — | `shared/types.ts:1227` |
| `deleted` | `string[]` | — | `shared/types.ts:1228` |
| `deletedCount` | `number` | — | `shared/types.ts:1229` |
| `spaceSaved` | `number` | — | `shared/types.ts:1230` |
| `preserved` | `string[]` | — | `shared/types.ts:1231` |
| `error` | `?: string` | — | `shared/types.ts:1232` |

### `shared/types.RestoreEditFolderResponse` — interface — `shared/types.ts:1236-1243`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1237` |
| `folder` | `EditFolderKey → shared/types.EditFolderKey` | — | `shared/types.ts:1238` |
| `restored` | `string[]` | — | `shared/types.ts:1239` |
| `restoredCount` | `number` | — | `shared/types.ts:1240` |
| `warnings` | `?: string[]` | — | `shared/types.ts:1241` |
| `error` | `?: string` | — | `shared/types.ts:1242` |

### `shared/types.SplitChapterRequest` — interface — `shared/types.ts:1246-1249`

| field | type | default | at |
|---|---|---|---|
| `chapter` | `string` | — | `shared/types.ts:1247` |
| `splitAtSequence` | `number` | — | `shared/types.ts:1248` |

### `shared/types.SplitChapterResponse` — interface — `shared/types.ts:1251-1259`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1252` |
| `sourceChapter` | `string` | — | `shared/types.ts:1253` |
| `newChapter` | `string` | — | `shared/types.ts:1254` |
| `filesMoved` | `number` | — | `shared/types.ts:1255` |
| `cascadedChapters` | `number` | — | `shared/types.ts:1256` |
| `undoMapping` | `Array<{ oldFilename: string; newFilename: string }>` | — | `shared/types.ts:1257` |
| `error` | `?: string` | — | `shared/types.ts:1258` |

### `shared/types.UndoRenameResponse` — interface — `shared/types.ts:1262-1266`

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1263` |
| `filesReverted` | `number` | — | `shared/types.ts:1264` |
| `error` | `?: string` | — | `shared/types.ts:1265` |

### `shared/types.MicCheckTick` — interface — `shared/types.ts:1282-1308`

| field | type | default | at | note |
|---|---|---|---|---|
| `t` | `number` | — | `shared/types.ts:1284` | Milliseconds since session start. |
| `mode` | `MicCheckMode → shared/types.MicCheckMode` | — | `shared/types.ts:1289` | DECLARED — which screen the operator pressed. Authoritative, never inferred. |
| `shortTermLufs` | `number \| null` | — | `shared/types.ts:1290` |  |
| `samplePeakDbfs` | `number \| null` | — | `shared/types.ts:1291` |  |
| `clipCount` | `number` | — | `shared/types.ts:1292` |  |
| `nearClipCount` | `number` | — | `shared/types.ts:1293` |  |
| `windowFull` | `boolean` | — | `shared/types.ts:1295` | False until a full 3 s short-term window has been observed. |
| `speechDetected` | `boolean` | — | `shared/types.ts:1307` | MEASURED — does THIS tick contain speech (level vs the floor)? |

### `shared/types.MicCheckEvent` — interface — `shared/types.ts:1325-1331`

A timestamped observation. Persisted because it CANNOT be re-derived later: a level

| field | type | default | at | note |
|---|---|---|---|---|
| `t` | `number` | — | `shared/types.ts:1326` |  |
| `kind` | `MicCheckEventKind → shared/types.MicCheckEventKind` | — | `shared/types.ts:1327` |  |
| `label` | `string` | — | `shared/types.ts:1329` | Phrased as an observation, never an attributed cause. |
| `deltaDb` | `?: number` | — | `shared/types.ts:1330` |  |

### `shared/types.MicCheckConstraints` — interface — `shared/types.ts:1334-1339`

The four-way constraint report: what we asked for vs what we actually got.

| field | type | default | at |
|---|---|---|---|
| `asked` | `Record<string, unknown>` | — | `shared/types.ts:1335` |
| `got` | `Record<string, unknown>` | — | `shared/types.ts:1336` |
| `capable` | `Record<string, unknown> \| null` | — | `shared/types.ts:1337` |
| `supported` | `Record<string, unknown>` | — | `shared/types.ts:1338` |

### `shared/types.MicCheckProbe` — interface — `shared/types.ts:1343-1349`

| field | type | default | at |
|---|---|---|---|
| `verdict` | `MicCheckProbeVerdict → shared/types.MicCheckProbeVerdict` | — | `shared/types.ts:1344` |
| `findings` | `string[]` | — | `shared/types.ts:1345` |
| `capturedLevelDbfs` | `number` | — | `shared/types.ts:1346` |
| `levelDriftDb` | `number` | — | `shared/types.ts:1347` |
| `deepestNotchDb` | `number` | — | `shared/types.ts:1348` |

### `shared/types.MicCheckNotMeasured` — interface — `shared/types.ts:1356-1359`

Every metric NOT measured, and why. This is the grey-never-becomes-green rule

| field | type | default | at |
|---|---|---|---|
| `metric` | `string` | — | `shared/types.ts:1357` |
| `reason` | `string` | — | `shared/types.ts:1358` |

### `shared/types.MicCheckDevice` — interface — `shared/types.ts:1361-1366`

| field | type | default | at |
|---|---|---|---|
| `label` | `string` | — | `shared/types.ts:1362` |
| `sampleRate` | `number \| null` | — | `shared/types.ts:1363` |
| `channelCount` | `number \| null` | — | `shared/types.ts:1364` |
| `sampleSize` | `number \| null` | — | `shared/types.ts:1365` |

### `shared/types.MicCheckSummary` — interface — `shared/types.ts:1368-1380`

| field | type | default | at | note |
|---|---|---|---|---|
| `durationMs` | `number` | — | `shared/types.ts:1369` |  |
| `tickCount` | `number` | — | `shared/types.ts:1370` |  |
| `measurableTickCount` | `number` | — | `shared/types.ts:1372` | Ticks where the window was full AND speech was present — the only gradeable ones. |
| `shortTermLufs` | `{ min: number; max: number; mean: number } \| null` | — | `shared/types.ts:1374` | Null when no tick was ever measurable. Never silently 0. |
| `driftLu` | `number \| null` | — | `shared/types.ts:1376` | Widest observed spread in LUFS. Large => the level drifted rather than held. |
| `sessionPeakDbfs` | `number \| null` | — | `shared/types.ts:1377` |  |
| `clipCount` | `number` | — | `shared/types.ts:1378` |  |
| `nearClipCount` | `number` | — | `shared/types.ts:1379` |  |

### `shared/types.MicCheckSession` — interface — `shared/types.ts:1382-1398`

| field | type | default | at | note |
|---|---|---|---|---|
| `sessionId` | `string` | — | `shared/types.ts:1383` |  |
| `startedAt` | `string` | — | `shared/types.ts:1384` |  |
| `finishedAt` | `string \| null` | — | `shared/types.ts:1385` |  |
| `projectCode` | `string \| null` | — | `shared/types.ts:1387` | Active project at session start, if any. Lets a report attach to a take later. |
| `workletVersion` | `string \| null` | — | `shared/types.ts:1388` |  |
| `device` | `MicCheckDevice → shared/types.MicCheckDevice` | — | `shared/types.ts:1389` |  |
| `constraints` | `MicCheckConstraints \| null → shared/types.MicCheckConstraints` | — | `shared/types.ts:1390` |  |
| `probe` | `MicCheckProbe \| null → shared/types.MicCheckProbe` | — | `shared/types.ts:1391` |  |
| `summary` | `MicCheckSummary \| null → shared/types.MicCheckSummary` | — | `shared/types.ts:1392` |  |
| `series` | `MicCheckTick[] → shared/types.MicCheckTick` | — | `shared/types.ts:1393` |  |
| `events` | `MicCheckEvent[] → shared/types.MicCheckEvent` | — | `shared/types.ts:1394` |  |
| `roomReferenceLufs` | `number \| null` | — | `shared/types.ts:1396` | Noise floor captured during ROOM mode, in LUFS. Null when never captured. |
| `not_measured` | `MicCheckNotMeasured[] → shared/types.MicCheckNotMeasured` | — | `shared/types.ts:1397` |  |

### `shared/types.MicCheckSessionListEntry` — interface — `shared/types.ts:1401-1409`

Listing entry — the summary fields, without the series.

| field | type | default | at |
|---|---|---|---|
| `sessionId` | `string` | — | `shared/types.ts:1402` |
| `startedAt` | `string` | — | `shared/types.ts:1403` |
| `finishedAt` | `string \| null` | — | `shared/types.ts:1404` |
| `projectCode` | `string \| null` | — | `shared/types.ts:1405` |
| `deviceLabel` | `string` | — | `shared/types.ts:1406` |
| `summary` | `MicCheckSummary \| null → shared/types.MicCheckSummary` | — | `shared/types.ts:1407` |
| `probeVerdict` | `MicCheckProbeVerdict \| null → shared/types.MicCheckProbeVerdict` | — | `shared/types.ts:1408` |

### `shared/types.MicCheckLiveResponse` — interface — `shared/types.ts:1422-1430`

GET /api/query/miccheck/live

| field | type | default | at | note |
|---|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1423` |  |
| `active` | `boolean` | — | `shared/types.ts:1424` |  |
| `measurable` | `boolean` | — | `shared/types.ts:1425` |  |
| `reason` | `string \| null` | — | `shared/types.ts:1427` | Always populated when active=false or measurable=false. |
| `session` | `MicCheckSession \| null → shared/types.MicCheckSession` | — | `shared/types.ts:1428` |  |
| `latest` | `MicCheckTick \| null → shared/types.MicCheckTick` | — | `shared/types.ts:1429` |  |

### `shared/types.RecordingSetSummary` — interface — `shared/types.ts:1439-1453`

One row of the "All sets" overview.

| field | type | default | at | note |
|---|---|---|---|---|
| `id` | `string` | — | `shared/types.ts:1440` |  |
| `title` | `string` | — | `shared/types.ts:1441` |  |
| `role` | `RecordingSetRole → shared/types.RecordingSetRole` | — | `shared/types.ts:1442` |  |
| `listed` | `boolean` | — | `shared/types.ts:1444` | False when the folder is on disk but hub/sets.json does not name it. |
| `takes` | `number` | — | `shared/types.ts:1446` | Takes in the set's recordings/ (.mov + .mp4). |
| `chapters` | `number` | — | `shared/types.ts:1448` | Distinct chapters (they restart at 01 in every set). |
| `durationSec` | `number` | — | `shared/types.ts:1450` | Sum of take durations, seconds; takes whose length can't be read add nothing. |
| `transcribed` | `number` | — | `shared/types.ts:1452` | Takes with a .txt transcript. |

### `shared/types.RecordingSetsResponse` — interface — `shared/types.ts:1456-1464`

GET /api/sets

| field | type | default | at | note |
|---|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1457` |  |
| `hasSets` | `boolean` | — | `shared/types.ts:1459` | False for a project without hub/sets/: it is one implicit set and no strip is shown. |
| `active` | `string \| null` | — | `shared/types.ts:1461` | The set new takes are named into; null without sets. |
| `sets` | `RecordingSetSummary[] → shared/types.RecordingSetSummary` | — | `shared/types.ts:1462` |  |
| `error` | `?: string` | — | `shared/types.ts:1463` |  |

### `shared/types.RecordingSetChangeResponse` — interface — `shared/types.ts:1467-1473`

POST /api/sets and POST /api/sets/active. `reason` says why nothing changed.

| field | type | default | at |
|---|---|---|---|
| `success` | `boolean` | — | `shared/types.ts:1468` |
| `active` | `?: string \| null` | — | `shared/types.ts:1469` |
| `sets` | `?: RecordingSetSummary[] → shared/types.RecordingSetSummary` | — | `shared/types.ts:1470` |
| `error` | `?: string` | — | `shared/types.ts:1471` |
| `reason` | `?: 'no-project' \| 'not-a-set-project' \| 'bad-id' \| 'set-exists' \| 'no-such-set'` | — | `shared/types.ts:1472` |

## Cannot be mirrored

These were looked at and could not be resolved to an authority. **Nothing is guessed for them.** Each is a real gap in this page.

| subject | why | looked at |
|---|---|---|
| 2 hand-written declaration file(s) excluded by default | `*.d.ts` is excluded so build output cannot shadow its source; these have no sibling source, so their declarations are NOT on this page. Re-run with --no-default-excludes (and your own --exclude list) to include them. | `client/src/vite-env.d.ts`<br>`server/src/types/string-comparisons.d.ts` |
| schemas built by `defineFailureCodes(...)` (1 use) | built by calling `defineFailureCodes(...)` imported from `@flivideo/core`; package helpers are not expanded - see that package's own mirror | `defineFailureCodes({ 'invalid-input': JSONRPC_CODES.invalidParams, 'unknown-capability': JSONRPC_CODES.methodNotFound, internal: JSONRPC_CO… (server/src/door/describe.ts:26)` |
| shared/contextSchemas.ContextBodySchema | shape computed by `.partial(...)` - a transform of another schema, not expanded | `z.object({ brand: NonEmpty, project: NonEmpty, video: VideoFolderName }).partial() (shared/contextSchemas.ts:15)` |

### Declared but not read

The census found these top-level declarations and the extractor did not mirror them. Nothing else about them is on this page.

| family | count | declarations |
|---|---|---|
| object constant | 16 | `client/src/components/shared/ShipsSelector.SHIPS_LABEL` `client/src/components/shared/ShipsSelector.tsx:17`<br>`client/src/constants/queryKeys.QUERY_KEYS` `client/src/constants/queryKeys.ts:5`<br>`client/src/constants/stages.STAGE_DISPLAY` `client/src/constants/stages.ts:4`<br>`client/src/utils/screenPrincipal.POLL_HEADERS` `client/src/utils/screenPrincipal.ts:14`<br>`client/src/utils/transcriptionCancel.FLIHUB_QUEUE_CANCEL` `client/src/utils/transcriptionCancel.ts:13`<br>`server/src/config/configManager.DEFAULT_DISK_THRESHOLDS` `server/src/config/configManager.ts:7`<br>`server/src/config/env.env` `server/src/config/env.ts:21`<br>`server/src/config/logger.log` `server/src/config/logger.ts:20`<br>`server/src/door/busy.LONG_VERBS` `server/src/door/busy.ts:25`<br>`server/src/door/describe.CAPABILITIES` `server/src/door/describe.ts:35`<br>`server/src/utils/formatters.STATUS` `server/src/utils/formatters.ts:151`<br>`shared/constants.FILE_SIZE` `shared/constants.ts:6`<br>`shared/constants.WATCHER` `shared/constants.ts:14`<br>`shared/naming.NAMING_RULES` `shared/naming.ts:48`<br>`shared/naming.PATTERNS` `shared/naming.ts:87`<br>`shared/types.STAGE_LABELS` `shared/types.ts:346` |
| array constant | 13 | `client/src/constants/stages.STAGE_ORDER` `client/src/constants/stages.ts:73`<br>`client/src/hooks/useBrollApi.BROLL_QUERY_KEY` `client/src/hooks/useBrollApi.ts:12`<br>`client/src/hooks/useOpenContextApi.OPEN_CONTEXT_KEY` `client/src/hooks/useOpenContextApi.ts:8`<br>`client/src/hooks/useSetsApi.SETS_QUERY_KEY` `client/src/hooks/useSetsApi.ts:12`<br>`client/src/utils/micGrading.SHORT_TERM_GREEN` `client/src/utils/micGrading.ts:38`<br>`server/src/config/configManager.DEFAULT_FILE_EXTENSIONS` `server/src/config/configManager.ts:18`<br>`server/src/events/routeTable.ROUTES` `server/src/events/routeTable.ts:163`<br>`server/src/utils/holdUtils.HOLD_EXCLUDES` `server/src/utils/holdUtils.ts:10`<br>`shared/apiRegistry.API_ENDPOINTS` `shared/apiRegistry.ts:38`<br>`shared/contextSchemas.REFUSAL_CODES` `shared/contextSchemas.ts:36`<br>`shared/naming.RECORDING_EXTENSIONS` `shared/naming.ts:21`<br>`shared/types.DEFAULT_PROJECT_STAGES` `shared/types.ts:333`<br>`shared/types.DEFAULT_TAGS` `shared/types.ts:294` |
| const built by a call (helper or non-zod call) | 11 | `client/src/config.API_URL` `client/src/config.ts:14`<br>`client/src/hooks/useStorageApi.useArchiveProject` `client/src/hooks/useStorageApi.ts:84`<br>`client/src/hooks/useStorageApi.useHeldArchiveProject` `client/src/hooks/useStorageApi.ts:88`<br>`client/src/hooks/useStorageApi.useHoldProject` `client/src/hooks/useStorageApi.ts:82`<br>`client/src/hooks/useStorageApi.useRestoreHeld` `client/src/hooks/useStorageApi.ts:83`<br>`client/src/hooks/useStorageApi.useUnarchiveProject` `client/src/hooks/useStorageApi.ts:85`<br>`client/src/hooks/useVideoPlayback.SPEED_STORAGE_KEY` `client/src/hooks/useVideoPlayback.ts:15`<br>`client/src/hooks/useVideoPlayback.speedMemory` `client/src/hooks/useVideoPlayback.ts:19`<br>`server/src/config/logger.logger` `server/src/config/logger.ts:5`<br>`server/src/utils/brollRegister.DEFAULT_CONTROL_JSON` `server/src/utils/brollRegister.ts:52`<br>`server/src/utils/poemWuiUtils.BUNDLED_BRAND_CONFIG` `server/src/utils/poemWuiUtils.ts:11` |
| class | 10 | `client/src/hooks/useConfigApi.BrandConfigSaveError` `client/src/hooks/useConfigApi.ts:92`<br>`client/src/utils/micTrajectory.TrajectoryTracker` `client/src/utils/micTrajectory.ts:69`<br>`server/src/WatcherManager.WatcherManager` `server/src/WatcherManager.ts:29`<br>`server/src/middleware/errorHandler.AppError` `server/src/middleware/errorHandler.ts:15`<br>`server/src/utils/flitoolsClient.FlitoolsError` `server/src/utils/flitoolsClient.ts:59`<br>`server/src/utils/managedBrandConfig.BrandWriteRefusedError` `server/src/utils/managedBrandConfig.ts:66`<br>`server/src/utils/managedBrandConfig.ChangedElsewhereError` `server/src/utils/managedBrandConfig.ts:54`<br>`server/src/utils/managedBrandConfig.MissingBlocksError` `server/src/utils/managedBrandConfig.ts:88`<br>`server/src/utils/segmentOps.SegmentOpFailed` `server/src/utils/segmentOps.ts:522`<br>`server/src/utils/segmentOps.SegmentOpRefused` `server/src/utils/segmentOps.ts:79` |
| utility-type alias (`Pick` / `Omit` / `Record` / generic instance) | 7 | `client/src/components/MicCheckSnapshot.Analyser` `client/src/components/MicCheckSnapshot.tsx:34`<br>`server/src/door/dispatch.Params` `server/src/door/dispatch.ts:13`<br>`server/src/events/routeTable.Extra` `server/src/events/routeTable.ts:76`<br>`server/src/events/routeTable.InputSchema` `server/src/events/routeTable.ts:31`<br>`server/src/events/seam.Input` `server/src/events/seam.ts:88`<br>`server/src/routes/miccheck.IO` `server/src/routes/miccheck.ts:32`<br>`server/src/utils/openContext.ContextController` `server/src/utils/openContext.ts:287` |
| union of named or mixed types | 4 | `client/src/App.ConfigFocusSection` `client/src/App.tsx:88`<br>`client/src/hooks/useShiftHover.LegacyImageData` `client/src/hooks/useShiftHover.ts:25`<br>`server/src/utils/openContext.LaunchResult` `server/src/utils/openContext.ts:62`<br>`shared/types.ProjectStageOverride` `shared/types.ts:329` |
| alias of another value (`X = Y`) | 2 | `client/src/hooks/useVideoPlayback.SPEED_PRESETS` `client/src/hooks/useVideoPlayback.ts:13`<br>`server/src/events/seam.UNNAMED` `server/src/events/seam.ts:40` |
| constant (other form) | 1 | `client/src/hooks/useVideoAspect.DEFAULT_ASPECT` `client/src/hooks/useVideoAspect.ts:12` |
| derived type (`keyof typeof`, indexed access, `typeof`) | 1 | `server/src/config/env.Env` `server/src/config/env.ts:29` |
| generic type alias | 1 | `server/src/utils/aspectCheck.Same` `server/src/utils/aspectCheck.ts:14` |
| instance constant (`new ...`) | 1 | `server/src/events/manifest.STARRED_VERBS` `server/src/events/manifest.ts:35` |
| template-literal type or union | 1 | `server/src/events/routeTable.IdSource` `server/src/events/routeTable.ts:28` |

## Findings — changes needed in the target application

These are refactors of the **application**, not of this mirror. Each one converts a derived section into a declared one.

1. `client/src/components/ApiExplorer.tsx:156` — REFACTOR: the set for `selectedEndpoint.method` is inlined at client/src/components/ApiExplorer.tsx:156. Name it once (z.enum / literal union) so it has one authority.
2. `client/src/components/AssetsPage.tsx:209` — REFACTOR: the set for `stored` is inlined at client/src/components/AssetsPage.tsx:209. Name it once (z.enum / literal union) so it has one authority.
3. `client/src/components/AssetsPage.tsx:217` — REFACTOR: the set for `stored` is inlined at client/src/components/AssetsPage.tsx:217. Name it once (z.enum / literal union) so it has one authority.
4. `client/src/components/ConfigPanel.tsx:844` — REFACTOR: `preset` is a closed set enforced only by control flow at client/src/components/ConfigPanel.tsx:844. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
5. `client/src/components/InboxPage.tsx:19-30` — REFACTOR (minor): `VIEWABLE_EXTENSIONS` at client/src/components/InboxPage.tsx:19 names the set but does not type it. A z.enum or `as const` + `typeof VIEWABLE_EXTENSIONS[number]` would make a wrong value a static error rather than a runtime miss.
6. `client/src/components/TranscriptionsPage.tsx:333` — REFACTOR: `status` is a closed set enforced only by control flow at client/src/components/TranscriptionsPage.tsx:333. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
7. `client/src/utils/projectFilters.ts:39` — REFACTOR: `activePreset` is a closed set enforced only by control flow at client/src/utils/projectFilters.ts:39. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
8. `server/src/routes/assets.ts:30` — REFACTOR (minor): `IMAGE_EXTENSIONS` at server/src/routes/assets.ts:30 names the set but does not type it. A z.enum or `as const` + `typeof IMAGE_EXTENSIONS[number]` would make a wrong value a static error rather than a runtime miss.
9. `server/src/routes/projects.ts:148` — REFACTOR: the set for `priority` is inlined at server/src/routes/projects.ts:148. Name it once (z.enum / literal union) so it has one authority.
10. `server/src/routes/system.ts:58` — REFACTOR: `platform` is a closed set enforced only by control flow at server/src/routes/system.ts:58. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
11. `server/src/routes/thumbs.ts:11` — REFACTOR (minor): `IMAGE_EXTENSIONS` at server/src/routes/thumbs.ts:11 names the set but does not type it. A z.enum or `as const` + `typeof IMAGE_EXTENSIONS[number]` would make a wrong value a static error rather than a runtime miss.
12. `server/src/routes/transcriptions.ts:890` — REFACTOR: the set for `scope` is inlined at server/src/routes/transcriptions.ts:890. Name it once (z.enum / literal union) so it has one authority.
13. `server/src/routes/video.ts:98` — REFACTOR: `folder` is a closed set enforced only by control flow at server/src/routes/video.ts:98. Declare it once (a z.enum or a literal union type) and type the subject with it; until then this section is DERIVED and will drift silently.
14. `server/src/routes/video.ts:178` — REFACTOR: the set for `ext` is inlined at server/src/routes/video.ts:178. Name it once (z.enum / literal union) so it has one authority.
15. `server/src/routes/video.ts:264` — REFACTOR: the set for `ext` is inlined at server/src/routes/video.ts:264. Name it once (z.enum / literal union) so it has one authority.
16. `server/src/utils/chapterExtraction.ts:208` — REFACTOR: the set for `word.toLowerCase()` is inlined at server/src/utils/chapterExtraction.ts:208. Name it once (z.enum / literal union) so it has one authority.
17. `server/src/utils/loopback.ts:13` — REFACTOR (minor): `LOOPBACK_HOSTS` at server/src/utils/loopback.ts:13 names the set but does not type it. A z.enum or `as const` + `typeof LOOPBACK_HOSTS[number]` would make a wrong value a static error rather than a runtime miss.
18. `server/src/utils/segmentOps.ts:456` — REFACTOR: the set for `op.mode` is inlined at server/src/utils/segmentOps.ts:456. Name it once (z.enum / literal union) so it has one authority.

---

Regenerate: `schema-mirror` skill → `extract_typescript.py` + `render_mirror.py`. Check for drift: `verify_mirror.py`.
