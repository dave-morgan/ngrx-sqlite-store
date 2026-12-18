import * as i0 from "@angular/core";
import { EffectRef, EnvironmentProviders, InjectionToken, Injector, ModuleWithProviders, Signal } from "@angular/core";
import { SqlJsStatic } from "sql.js";
import * as ngrx from "@ngrx/store";
import { ACTIVE_RUNTIME_CHECKS, Action, Action as Action$1, ActionCreator, ActionCreator as ActionCreator$1, ActionCreatorProps, ActionReducer, ActionReducer as ActionReducer$1, ActionReducerFactory, ActionReducerMap, ActionReducerMap as ActionReducerMap$1, ActionType, ActionType as ActionType$1, ActionsSubject, Creator, DefaultProjectorFn, FEATURE_REDUCERS, FEATURE_STATE_PROVIDER, FeatureConfig, FeatureSlice, FeatureSlice as FeatureSlice$1, FunctionWithParametersType, INIT, INITIAL_REDUCERS, INITIAL_STATE, META_REDUCERS, MemoizeFn, MemoizedProjection, MemoizedSelector, MemoizedSelector as MemoizedSelector$1, MemoizedSelectorWithProps, MetaReducer, MetaReducer as MetaReducer$1, NotAllowedCheck, REDUCER_FACTORY, ROOT_STORE_PROVIDER, ReducerManagerDispatcher, ReducerObservable, ReducerTypes, RootStoreConfig, RootStoreConfig as RootStoreConfig$1, RuntimeChecks, STORE_FEATURES, ScannedActionsSubject, SelectSignalOptions, SelectSignalOptions as SelectSignalOptions$1, Selector, SelectorWithProps, StateObservable, StoreConfig, StoreConfig as StoreConfig$1, UPDATE, USER_PROVIDED_META_REDUCERS, USER_RUNTIME_CHECKS, combineReducers, compose, createAction, createActionGroup, createReducerFactory, defaultStateFn, emptyProps, isNgrxMockEnvironment, props, reduceState, setNgrxMockEnvironment, union } from "@ngrx/store";
import { BehaviorSubject, Observable, Observer, Operator } from "rxjs";
export type SqlValue = string | number | null | Uint8Array;
export type Row = Record<string, SqlValue>;
export interface SqlDriver {
  /** `firstQuery`: an optional parameterless read the driver may pipeline with open. */
  open(firstQuery?: string): Promise<void>;
  close(): Promise<void>;
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<{
    changes: number;
    lastId?: number;
  }>;
  query<R = Row>(sql: string, params?: SqlValue[]): Promise<R[]>;
  batch?(statements: {
    sql: string;
    params?: SqlValue[];
  }[], opts: {
    transaction: boolean;
  }): Promise<void>;
  /**
   * True when the transport executes calls strictly in call order, so a transaction may
   * issue the next `batch` before the previous one resolves (Phase 15f, ADR-0066).
   */
  readonly pipelined?: boolean;
  /** Internal RowWriter deletes may bypass native sync-metadata rewriting. */
  readonly directDeletes?: boolean;
  begin(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  /** Optional best-effort allocator/WAL reclamation, outside a committed bulk transaction. */
  releaseBulkMemory?(): Promise<void>;
  /** Optional hint before a transaction streams bulk batches; must not await a round trip. */
  beginBulk?(): void;
  /** Optional non-blocking WAL checkpoint, run by the engine when its queue is idle. */
  checkpoint?(): Promise<void>;
}
export declare const SQL_DRIVER: InjectionToken<SqlDriver>;
export interface SqlJsDriverOptions {
  sqlJs?: () => Promise<SqlJsStatic>;
  data?: Uint8Array;
  locateFile?: (file: string) => string;
}
/** SQLite in WASM. Browser apps must serve the WASM file and supply locateFile. */
export declare class SqlJsDriver implements SqlDriver {
  private readonly options;
  private db?;
  private readonly lifecycle;
  private opening?;
  constructor(options?: SqlJsDriverOptions);
  open(): Promise<void>;
  close(): Promise<void>;
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<{
    changes: number;
    lastId?: number;
  }>;
  query<R = Row>(sql: string, params?: SqlValue[]): Promise<R[]>;
  batch(statements: {
    sql: string;
    params?: SqlValue[];
  }[], opts: {
    transaction: boolean;
  }): Promise<void>;
  begin(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  export(): Uint8Array;
  private get database();
  private loadSqlJs;
}
export interface CapacitorSqliteDriverOptions {
  database: string;
  encrypted?: boolean;
  mode?: string;
  version?: number;
  readonly?: boolean;
  /**
   * Steady SQLite page cache per connection in KiB (ADR-0070). Bulk transactions raise it
   * to BULK_CACHE_KIB until idle maintenance restores it. Default 512; SQLite's own is 2000.
   */
  cacheKiB?: number;
}
export declare class CapacitorSqliteDriver implements SqlDriver {
  private readonly options;
  private sqlite?;
  private web;
  private db?;
  private android;
  /** Pending open-time verification, checked before the next operation resolves. */
  private verification?;
  /** wal_autocheckpoint is raised for a bulk transaction until idle maintenance. */
  private bulk;
  /** The open-time first query, issued in the same native burst as create/open. */
  private prefetched?;
  constructor(options: CapacitorSqliteDriverOptions);
  /** `firstQuery` (parameterless) is sent right after open, saving a startup round trip. */
  open(firstQuery?: string): Promise<void>;
  close(): Promise<void>;
  /** Reserved internal tables need literal deletes, not native sync rewriting. */
  get directDeletes(): boolean;
  /** Native Capacitor runs plugin calls in post order on one plugin thread/queue. */
  get pipelined(): boolean;
  /** Ordered and unawaited: precedes the bulk transaction's next statements. */
  beginBulk(): void;
  private get cacheKiB();
  releaseBulkMemory(): Promise<void>;
  checkpoint(): Promise<void>;
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<{
    changes: number;
    lastId?: number;
  }>;
  batch(statements: {
    sql: string;
    params?: SqlValue[];
  }[], opts: {
    transaction: boolean;
  }): Promise<void>;
  query<R = Row>(sql: string, params?: SqlValue[]): Promise<R[]>;
  begin(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  /** Issue first (ordered), then surface a failed open-time verification instead. */
  private verified;
  private get connection();
  private get database();
}
export declare class NonSerializableStateError extends Error {
  readonly path: string;
  constructor(path: string);
}
export declare class RowCapExceededError extends Error {
  readonly path: string;
  readonly bytes: number;
  readonly cap: number;
  constructor(path: string, bytes: number, cap: number);
}
declare enum NodeKind {
  Null = 0,
  Bool = 1,
  Num = 2,
  Str = 3,
  Json = 4,
  Obj = 5,
  Arr = 6,
  Chunked = 7,
  Entity = 8
}
type StorageHint = 'collection' | 'inline' | 'entity';
interface StoragePolicyOptions {
  rowCap?: number;
  promotionThreshold?: number;
  hints?: Record<string, StorageHint>;
}
declare class StoragePolicy {
  readonly rowCap: number;
  readonly promotionThreshold: number;
  readonly hints: Record<string, StorageHint>;
  constructor(options?: StoragePolicyOptions);
  hint(path: string): StorageHint | undefined;
  decideKind(path: string, value: unknown, depth: number): NodeKind;
}
declare class ChangeSet {
  private readonly changed;
  private readonly root;
  private readonly physical;
  add(path: string): void;
  addEntity(coll: string, id: string): void;
  addEntityOrder(coll: string): void;
  /** Collections with entity row or order writes (drops replacement records on merge). */
  private readonly entityCollections;
  private touchEntities;
  physicalOverlaps(path: string): boolean;
  private record;
  paths(): readonly string[];
  overlaps(path: string): boolean;
  get isEmpty(): boolean;
  merge(other: ChangeSet, includeEntities?: boolean): void;
}
type SqlExecutor = Pick<SqlDriver, 'exec' | 'run' | 'query'> & {
  readonly directDeletes?: boolean;
  write?(sql: string, params?: SqlValue[]): Promise<void>;
};
interface Migration {
  version: number;
  up: (exec: SqlExecutor) => Promise<void>;
}
/** Metadata rows and index catalog read while opening an up-to-date database. */
interface BootCatalog {
  meta: Map<string, string>;
  indexes: {
    name: string;
    tbl_name: string;
    sql: string;
  }[];
}
interface TxContext extends SqlExecutor {
  changes: ChangeSet;
  afterCommit(callback: () => void | Promise<void>): void;
}
interface StorageEngineOptions {
  migrations?: Migration[];
}
declare const STORAGE_ENGINE_OPTIONS: InjectionToken<StorageEngineOptions>;
/**
 * Owns a single connection. All lifecycle operations, reads and writes share a
 * FIFO queue so reads only observe committed state. Use the supplied executor
 * inside callbacks: awaiting a nested engine operation would block the queue.
 * afterCommit failures reject the operation but cannot undo a successful commit.
 */
declare class StorageEngine {
  private readonly driver;
  private readonly options?;
  private readonly queue;
  private readonly state;
  private readonly notifications;
  readonly status: import("@angular/core").Signal<"closed" | "opening" | "ready" | "error">;
  readonly changes$: import("rxjs").Observable<ChangeSet>;
  private maintenance?;
  private finishMaintenance?;
  private maintenanceTimer?;
  private maintenanceKind?;
  private commitsSinceCheckpoint;
  private lastCommitAt;
  private failure?;
  private catalog?;
  /**
   * The open-time catalog while it is still exact: any statement that can change
   * metadata rows or the schema discards it (see `touchCatalog`).
   */
  bootCatalog(): BootCatalog | undefined;
  private touchCatalog;
  constructor(driver: SqlDriver, options?: StorageEngineOptions | undefined);
  open(): Promise<void>;
  /**
   * `releaseOnSend` (ADR-0070, startup only): when the transaction ends in one atomic batch on
   * an order-preserving transport, the queue is released as soon as that batch is issued;
   * later operations execute natively after it. Its notifications and callbacks then run
   * outside the queue, so it is only for transactions nothing has subscribed to yet.
   */
  transaction<T>(fn: (tx: TxContext) => Promise<T>, options?: {
    releaseOnSend?: boolean;
  }): Promise<{
    result: T;
    changes: ChangeSet;
  }>;
  /** `sent`: the queue has released the transaction; `committed`: its result (ADR-0070). */
  transactionStages<T>(fn: (tx: TxContext) => Promise<T>, options?: {
    releaseOnSend?: boolean;
  }): {
    sent: Promise<void>;
    committed: Promise<{
      result: T;
      changes: ChangeSet;
    }>;
  };
  /** A background failure after release (ADR-0070) fails the engine like a failed open. */
  fail(error: unknown): void;
  /** Queued to avoid seeing uncommitted data on the shared connection. */
  read<T>(fn: (query: SqlExecutor) => Promise<T>): Promise<T>;
  /** Resolves once every queued operation has finished. */
  drained(): Promise<void>;
  /** Resolves once no idle maintenance is scheduled or running. */
  maintained(): Promise<void>;
  private requestMaintenance;
  /**
   * Debounce: maintenance waits for MAINTENANCE_IDLE_MS without any commit. Commits only
   * stamp their time and the pending timer re-arms itself for the remaining interval:
   * clearing and re-creating a timer on every commit cost ~75 us per dispatch on Android
   * WebView (Phase 15w emission profile).
   */
  private postponeMaintenance;
  private runMaintenance;
  close(): Promise<void>;
  private executor;
  private assertReady;
  private rollback;
  static ɵfac: i0.ɵɵFactoryDeclaration<StorageEngine, [null, {
    optional: true;
  }]>;
  static ɵprov: i0.ɵɵInjectableDeclaration<any>;
}
interface NodeRow {
  path: string;
  parent: string | null;
  kind: NodeKind;
  pos: number | null;
  value: string | null;
}
interface EntityRow {
  sortkey?: string | null;
  coll: string;
  id: string;
  pos: number;
  data: string;
}
/** The sole mutation boundary for all three schema tables. */
declare class RowWriter {
  private readonly exec;
  private readonly changes;
  readonly rowCap: number;
  private readonly pending;
  constructor(exec: SqlExecutor, changes: ChangeSet, rowCap: number);
  private write;
  private check;
  private insert;
  insertNode(row: NodeRow, changePath?: string): void;
  insertChunk(path: string, seq: number, data: string, changePath?: string): void;
  insertEntity(row: EntityRow): void;
  flush(): Promise<void>;
  /** Size rows once, retaining only one bind/byte-bounded SQL group at a time. */
  private insertBatches;
  private jsonInsertBatches;
  updateValue(path: string, value: string | null, changePath?: string): Promise<void>;
  /** A leaf changing between row-free kinds (scalars, inline JSON): one row update. */
  updateKindValue(path: string, kind: number, value: string | null, changePath?: string): Promise<void>;
  updatePosition(path: string, pos: number, changePath?: string): Promise<void>;
  updateEntity(coll: string, id: string, data: string): Promise<void>;
  writeEntityRows(rows: EntityRow[], upsert: boolean, orderChanges?: ReadonlySet<string>, collectionReplacement?: boolean, options?: {
    canonicalJson?: boolean;
    holdTail?: boolean;
  }): Promise<EntityRow[]>;
  updateEntitySortKey(coll: string, id: string, sortkey: string): Promise<void>;
  deleteEntities(coll: string, ids?: readonly string[], beforeChange?: (row: {
    id: string;
    data: string;
  }) => () => void): Promise<{
    id: string;
    data: string;
  }[]>;
  /** Delete entity data and promoted entity subtrees, preserving collection extras. */
  clearEntities(coll: string): Promise<void>;
  updateEntityPosition(coll: string, id: string, pos: number): Promise<void>;
  deleteEntity(coll: string, id: string): Promise<void>;
  deleteLeaf(path: string, changePath?: string): Promise<void>;
  deleteLeaves(paths: readonly string[], changePath?: string): Promise<void>;
  deleteChunks(path: string, changePath?: string): Promise<void>;
  deletePrefix(path: string, changePath?: string): Promise<void>;
}
interface Location {
  parent: string | null;
  pos: number | null;
}
declare function writeSubtree(exec: SqlExecutor, path: string, value: unknown, changes: ChangeSet, policy?: StoragePolicy, knownLocation?: Location): Promise<void>;
declare function diffWrite(exec: SqlExecutor, path: string, prev: unknown, next: unknown, changes: ChangeSet, policy?: StoragePolicy, knownLocation?: Location): Promise<void>;
declare function deleteSubtree(exec: SqlExecutor, path: string, changes: ChangeSet): Promise<void>;
/** Stateless facade: callers supply the current transaction executor/ChangeSet. */
declare class NodeStore {
  readonly policy: StoragePolicy;
  constructor(policy?: StoragePolicy);
  read(exec: SqlExecutor, path: string, onRows?: (rows: NodeRow[]) => void): Promise<unknown | undefined>;
  write(exec: SqlExecutor, path: string, value: unknown, changes: ChangeSet): Promise<void>;
  diffWrite(exec: SqlExecutor, path: string, prev: unknown, next: unknown, changes: ChangeSet, location?: Location): Promise<void>;
  delete(exec: SqlExecutor, path: string, changes: ChangeSet): Promise<void>;
}
type EntityId$1 = string | number;
interface EntityInput<T> {
  id: EntityId$1;
  entity: T;
  pos?: number;
}
interface EntityPageRow<T> {
  id: EntityId$1;
  entity: T;
  pos: number;
}
/** Indexed entity operations on the current transaction's executor. */
declare class EntityTx<T> {
  private readonly sql;
  private readonly nodes;
  private readonly changes;
  private readonly coll;
  private readonly onWrite;
  private readonly committedRow?;
  private sortKey?;
  private readonly cached;
  private readonly writer;
  private snapshot?;
  constructor(sql: SqlExecutor, nodes: NodeStore, changes: ChangeSet, coll: string, onWrite: () => void, snapshot?: unknown, committedRow?: ((id: string) => EntityRow | undefined) | undefined);
  invalidate(): void;
  prepareSortKey(sortKey: (entity: T) => string | number): Promise<void>;
  private key;
  validateSortKeys(): Promise<void>;
  private changed;
  private track;
  private row;
  private value;
  get(id: EntityId$1): Promise<T | undefined>;
  getPosition(id: EntityId$1): Promise<number | undefined>;
  getMany(ids: readonly EntityId$1[]): Promise<(T | undefined)[]>;
  has(id: EntityId$1): Promise<boolean>;
  count(): Promise<number>;
  ids(): Promise<EntityId$1[]>;
  page(offset: number, limit: number): Promise<EntityPageRow<T>[]>;
  private lastPosition;
  private data;
  private encodeInput;
  insert(rows: readonly EntityInput<T>[], options?: {
    pos?: number | readonly number[];
  }): Promise<void>;
  private insertRows;
  /** Full replacement invalidates the collection instead of retaining one delta per row. */
  replaceAll(rows: readonly EntityInput<T>[]): Promise<void>;
  /**
   * Large replacement: validate and encode one chunk while the previous chunk executes
   * natively. A savepoint keeps validation all-or-nothing: a failure rolls the
   * collection back before rethrowing, so a caught error leaves the rows intact.
   */
  private streamReplace;
  upsert(rows: readonly EntityInput<T>[]): Promise<void>;
  update(id: EntityId$1, entity: T): Promise<void>;
  setPosition(id: EntityId$1, pos: number): Promise<void>;
  remove(ids: readonly EntityId$1[]): Promise<void>;
  clear(): Promise<void>;
  positionForUpdate(id: EntityId$1, entity: T, comparer: (left: T, right: T) => number): Promise<number>;
  positionFor(entity: T, comparer: (left: T, right: T) => number, excludeId?: EntityId$1): Promise<number>;
}
declare const STORE_TX_BRAND: unique symbol;
declare function isStoreTx(value: unknown): value is StoreTx;
interface CommittedCache$1 {
  peek(fullPath: string): unknown | undefined;
  /** A fresh cached owner may prove that a path is absent. */
  ready?(fullPath: string): boolean;
  peekEntity?(coll: string, id: string): EntityRow | undefined;
  location?(path: string): Pick<NodeRow, 'parent' | 'pos'> | undefined;
}
/** A feature-scoped view of the executor; never queues nested engine work. */
export declare class StoreTx<S = unknown> {
  private readonly nodes;
  readonly sql: SqlExecutor;
  private readonly changes;
  private readonly cache;
  private readonly committedCache;
  private readonly initialState?;
  private readonly resetAllFeatures?;
  readonly [STORE_TX_BRAND] = true;
  private readonly entityCollections;
  private readonly root;
  private readonly locations;
  /** Physical child positions per parent path, valid until the parent itself is rewritten. */
  private readonly childPositions;
  constructor(featureKey: string, nodes: NodeStore, sql: SqlExecutor, changes: ChangeSet, cache?: Map<string, unknown>, committedCache?: CommittedCache$1, initialState?: S | undefined, resetAllFeatures?: (() => Promise<void>) | undefined);
  private fullPath;
  entities<T = unknown>(path?: string): EntityTx<T>;
  /**
   * Synchronously true when `value` is the identical value already at `path` (cached in
   * this transaction or committed and unchanged since). set() would return early for it.
   */
  isCurrent(path: string, value: unknown): boolean;
  /**
   * The feature root object when it is known without a read: cached in this transaction,
   * or committed and untouched since. isCurrent(key, v) equals `root[key] === v` for it.
   */
  currentRoot(): Readonly<Record<string, unknown>> | undefined;
  get<T = S>(path?: string): Promise<T>;
  /**
   * Phase 15x: read several uncached paths through one batched transport instead of one
   * native round trip each (for example every key of a reducer's returned partial).
   * Values and row locations land in this transaction's cache exactly as get() would
   * leave them; a later get()/set() of those paths reads nothing.
   */
  prefetch(paths: readonly string[]): Promise<void>;
  private load;
  /** Ancestors are dropped after writes and reloaded on demand; descendants expire. */
  private invalidate;
  set(path: string, value: unknown): Promise<void>;
  patch(path: string, partial: Record<string, unknown>): Promise<void>;
  delete(path: string): Promise<void>;
  private array;
  insert(path: string, value: unknown, index?: number): Promise<void>;
  removeAt(path: string, index: number): Promise<void>;
  move(path: string, from: number, to: number): Promise<void>;
  private checkIndex;
  resetFeature(): Promise<void>;
  resetAll(): Promise<void>;
}
declare const NSS_TX_REDUCER: unique symbol;
interface Handler<S> {
  kind: 'tx' | 'state';
  reducer: (tx: StoreTx<S>, action: Action$1) => void | Partial<S> | Promise<void | Partial<S>>;
}
interface TxReducerMetadata<S> {
  initialState: S;
  handlers: Map<string, Handler<S>[]>;
  /** Foreign reducers must observe every action, including unknown types. */
  fallback?: Handler<S>;
}
type TxReducer<S, A extends Action$1 = Action$1> = ActionReducer$1<S, A> & {
  readonly [NSS_TX_REDUCER]: TxReducerMetadata<S>;
};
interface ReducerTypes$1<S, Creators extends readonly ActionCreator$1[]> {
  types: { [Key in keyof Creators]: Creators[Key] extends ActionCreator$1<infer T> ? T : never; };
  handler: Handler<S>;
}
interface OnReducer<S, Creators extends readonly ActionCreator$1[], InferredState = S> {
  (tx: StoreTx<unknown extends S ? InferredState : S>, action: ActionType$1<Creators[number]>): void | Partial<unknown extends S ? InferredState : S> | Promise<void | Partial<unknown extends S ? InferredState : S>>;
}
export declare function on<S, Creators extends readonly ActionCreator$1[], InferredState = S>(...args: [...creators: Creators, reducer: OnReducer<S extends (infer State) ? State : never, Creators, InferredState>]): ReducerTypes$1<unknown extends S ? InferredState : S, Creators>;
export declare function onState<S, Creators extends readonly ActionCreator$1[], InferredState = S>(...args: [...creators: Creators, reducer: (state: unknown extends S ? InferredState : S, action: ActionType$1<Creators[number]>) => unknown extends S ? InferredState : S]): ReducerTypes$1<unknown extends S ? InferredState : S, Creators>;
export declare function createReducer<S, A extends Action$1 = Action$1>(initialState: S, ...ons: ReducerTypes$1<S, readonly ActionCreator$1[]>[]): TxReducer<S, A>;
declare function isTxReducer<S = unknown>(value: unknown): value is TxReducer<S>;
declare function getTxReducerMetadata<S>(reducer: ActionReducer$1<S>): TxReducerMetadata<S>;
export declare function fromSyncReducer<S, A extends Action$1 = Action$1>(classic: ActionReducer$1<S, A>): TxReducer<S, A>;
declare function runHandlers<S>(reducer: ActionReducer$1<S>, tx: StoreTx<S>, action: Action$1): Promise<void>;
declare const NSS_ENTITY_BRAND: unique symbol;
declare function validateQueryIndexes(fields: readonly string[]): readonly string[];
declare function getQueryIndexes(value: object): readonly string[];
declare function brandEntityState<T extends object>(obj: T, queryIndexes?: readonly string[]): T;
declare function isBrandedEntity(value: object): boolean;
interface EntityValue {
  ids: (string | number)[];
  entities: Record<string, unknown>;
  [key: string]: unknown;
}
/** Internal plan for equivalent concurrent entity-count transports (ADR-0081). */
interface EntityCountPlan {
  path: string;
  predicate: string;
  params: SqlValue[];
}
interface SqlReader {
  query<R = Row>(sql: string, params?: SqlValue[], columns?: readonly string[], entityCount?: EntityCountPlan): Promise<R[]>;
}
interface QueryOptions<T> {
  path: string;
  key: string;
  initial: T;
}
declare const queryViews: WeakMap<object, ReadonlyMap<string, unknown>>;
export declare function createQuerySelector<T, S = object>(options: QueryOptions<T>, reader: (sql: SqlReader) => Promise<T>): MemoizedSelector$1<S, T>;
declare function querySelector<S, T>(options: QueryOptions<T>, reader: (sql: SqlReader) => Promise<T>, classic: (state: S) => T, entity?: QuerySource['entity']): MemoizedSelector$1<S, T>;
declare const NSS_SOURCE: unique symbol;
declare const NSS_DEPS: unique symbol;
declare const NSS_QUERIES: unique symbol;
interface QuerySource {
  id: string;
  path: string;
  key: string;
  initial: unknown;
  reader: (sql: SqlReader) => Promise<unknown>;
  entity?: {
    kind: 'count' | 'exists' | 'page' | 'ids';
    fields: ReadonlySet<string>;
    test: (entity: unknown) => boolean;
    selectId: (entity: unknown) => string | number;
    sorted: boolean;
  };
}
declare function queryIdentity(path: string, key: string): string;
declare function querySources(selector: unknown): readonly QuerySource[];
declare const SELECT_OPERATOR: unique symbol;
type Dependencies = readonly string[] | 'dynamic';
interface SelectorMetadata {
  [NSS_QUERIES]?: readonly QuerySource[];
  [NSS_SOURCE]?: {
    path: string;
  };
  [NSS_DEPS]?: Dependencies;
}
declare function dependencies(selector: unknown): Dependencies;
declare function source<T extends object>(selector: T, path: string): T;
declare function derived<T extends object>(selector: T, args: unknown[]): T;
type NotCreator<T> = T extends ActionCreator$1 ? 'Action creator is not allowed to be dispatched. Did you forget to call it?' : unknown;
export declare class Store<T = object> extends Observable<T> implements Observer<Action$1> {
  private readonly actions;
  private readonly manager;
  private readonly core;
  private readonly selection;
  private readonly injector;
  readonly status: Signal<"closed" | "opening" | "ready" | "error">;
  constructor();
  select<K>(selector: (state: T) => K): Observable<K>;
  select<K, P>(selector: (state: T, props: P) => K, props: P): Observable<K>;
  select<A extends keyof T>(a: A): Observable<T[A]>;
  select<A extends keyof T, B extends keyof T[A]>(a: A, b: B): Observable<T[A][B]>;
  select<A extends keyof T, B extends keyof T[A], C extends keyof T[A][B]>(a: A, b: B, c: C): Observable<T[A][B][C]>;
  select<A extends keyof T, B extends keyof T[A], C extends keyof T[A][B], D extends keyof T[A][B][C]>(a: A, b: B, c: C, d: D): Observable<T[A][B][C][D]>;
  select<A extends keyof T, B extends keyof T[A], C extends keyof T[A][B], D extends keyof T[A][B][C], E extends keyof T[A][B][C][D]>(a: A, b: B, c: C, d: D, e: E): Observable<T[A][B][C][D][E]>;
  select<A extends keyof T, B extends keyof T[A], C extends keyof T[A][B], D extends keyof T[A][B][C], E extends keyof T[A][B][C][D], F extends keyof T[A][B][C][D][E]>(a: A, b: B, c: C, d: D, e: E, f: F): Observable<T[A][B][C][D][E][F]>;
  select<K = unknown>(a: string, b: string, c: string, d: string, e: string, f: string, ...rest: string[]): Observable<K>;
  [SELECT_OPERATOR](...args: unknown[]): Observable<unknown>;
  selectSignal<K>(selector: (state: T) => K, options?: SelectSignalOptions$1<K>): Signal<K>;
  lift<R>(operator: Operator<T, R>): Store<R>;
  dispatch<V extends Action$1>(action: V & NotCreator<V>): void;
  dispatch<V extends () => Action$1>(dispatchFn: V & NotCreator<V>, config?: {
    injector: Injector;
  }): EffectRef;
  dispatchAsync(action: Action$1): Promise<void>;
  next(action: Action$1): void;
  error(error: unknown): void;
  complete(): void;
  addReducer<S>(key: string, reducer: ActionReducer$1<S>): void;
  removeReducer(key: string): void;
  purgeFeature(key: string): Promise<void>;
  settle(): Promise<void>;
  materialize(): Promise<object>;
  static ɵfac: i0.ɵɵFactoryDeclaration<Store<any>, never>;
  static ɵprov: i0.ɵɵInjectableDeclaration<any>;
}
export declare class State<T = object> extends BehaviorSubject<T> {
  static readonly INIT: "@ngrx/store/init";
  constructor();
  ngOnDestroy(): void;
  static ɵfac: i0.ɵɵFactoryDeclaration<State<any>, never>;
  static ɵprov: i0.ɵɵInjectableDeclaration<any>;
}
interface SqliteFeatureConfig {
  /** Reuse state across store opens; defaults to false for a bridged `router` feature. */
  persist?: boolean;
  hints?: Record<string, StorageHint>;
  version?: number;
  onVersionMismatch?: 'error' | 'reseed';
}
interface SqliteStoreConfig {
  driver?: SqlDriver | (() => SqlDriver);
  features?: Record<string, SqliteFeatureConfig>;
  eager?: string[];
  /** Whole-store transport uses loaded paths by default; pin-all loads every feature. */
  wholeStore?: 'loaded' | 'pin-all';
  lruSize?: number;
  /** Estimated retained bytes allowed for inactive sources; defaults to 4 MiB. */
  cacheBudgetBytes?: number;
  actionHooks?: Array<(action: Action$1, tx: StoreTx<unknown>) => void | Promise<void>>;
}
interface SelectionEngine {
  select<T>(...args: unknown[]): Observable<T>;
  selectSignal<T>(...args: unknown[]): Signal<T>;
  pinAll(): () => void;
  materialize(): Promise<object>;
  preload(paths: string[]): Promise<void>;
}
interface CommittedCache {
  peek(fullPath: string): unknown | undefined;
  ready?(fullPath: string): boolean;
}
declare const SELECTION_ENGINE: InjectionToken<SelectionEngine>;
declare const COMMITTED_CACHE: InjectionToken<CommittedCache>;
declare const POST_COMMIT_HOOK: InjectionToken<((changes: ChangeSet) => Promise<void>)[]>;
declare const STORE_CONFIGURATION: InjectionToken<RootStoreConfig$1<any, Action$1<string>> & {
  sqlite?: SqliteStoreConfig;
}>;
declare const DEFAULT_META_REDUCER: MetaReducer$1;
interface RegisteredFeature {
  key: string;
  reducers: ActionReducer$1<any> | Record<string, ActionReducer$1<any>>;
  initialState?: unknown;
  metaReducers?: MetaReducer$1<any, any>[];
  sqlite?: SqliteFeatureConfig;
  reducerFactory?: import('@ngrx/store').ActionReducerFactory<any>;
}
export declare class ReducerManager extends BehaviorSubject<ActionReducer$1<any>> {
  private readonly core;
  readonly currentReducers: Record<string, ActionReducer$1<any>>;
  constructor();
  addFeature(feature: RegisteredFeature): void;
  addFeatures(features: RegisteredFeature[]): void;
  removeFeature(feature: Pick<RegisteredFeature, 'key'>): void;
  removeFeatures(features: Array<Pick<RegisteredFeature, 'key'>>): void;
  addReducer<S>(key: string, reducer: ActionReducer$1<S>): void;
  addReducers(reducers: Record<string, ActionReducer$1<any>>): void;
  removeReducer(key: string): void;
  removeReducers(keys: string[]): void;
  ngOnDestroy(): void;
  static ɵfac: i0.ɵɵFactoryDeclaration<ReducerManager, never>;
  static ɵprov: i0.ɵɵInjectableDeclaration<any>;
}
interface Prewarm {
  driver: SqlDriver;
  engine: StorageEngine;
  ready: Promise<void>;
  /** Session feature subtrees deleted before `ready` resolved. */
  cleared: readonly string[];
}
interface PrewarmFeature {
  key: string;
  persist?: boolean;
  router: boolean;
}
declare function registerPrewarm(providers: EnvironmentProviders, config: SqliteStoreConfig, features: PrewarmFeature[]): void;
declare function registerPrewarmFeature(providers: EnvironmentProviders, feature: PrewarmFeature): void;
declare const PREWARM_READY: InjectionToken<Promise<void> | undefined>;
/** Session subtrees the adopted prewarm deleted: startup seeding knows they are empty. */
declare const PREWARM_CLEARED: InjectionToken<readonly string[]>;
/** Start recovery and schema open before bootstrap; provideStore adopts by driver identity. */
export declare function prewarmSqliteStore(input?: SqliteStoreConfig | readonly unknown[]): Promise<void>;
declare function takePrewarm(driver: SqliteStoreConfig['driver']): Prewarm | undefined;
type SqliteRootConfig<T, A extends Action$1 = Action$1> = RootStoreConfig$1<T, A> & {
  sqlite?: SqliteStoreConfig;
};
type SqliteStateConfig<T, A extends Action$1 = Action$1> = StoreConfig$1<T, A> & {
  sqlite?: SqliteFeatureConfig;
};
export declare function provideStore<T = object, A extends Action$1 = Action$1>(reducers?: ActionReducerMap$1<T, A> | InjectionToken<ActionReducerMap$1<T, A>>, config?: SqliteRootConfig<T, A>): EnvironmentProviders;
export declare namespace provideStore {
  var prewarm: typeof prewarmSqliteStore;
}
export declare function provideState<T, A extends Action$1 = Action$1>(slice: FeatureSlice$1<T, A>): EnvironmentProviders;
export declare function provideState<T, A extends Action$1 = Action$1>(name: string, reducer: ActionReducer$1<T, A> | ActionReducerMap$1<T, A> | InjectionToken<ActionReducer$1<T, A> | ActionReducerMap$1<T, A>>, config?: SqliteStateConfig<T, A>): EnvironmentProviders;
export declare class StoreRootModule {
  constructor();
  static ɵfac: i0.ɵɵFactoryDeclaration<StoreRootModule, never>;
  static ɵmod: i0.ɵɵNgModuleDeclaration<StoreRootModule, never, never, never>;
  static ɵinj: i0.ɵɵInjectorDeclaration<StoreRootModule>;
}
export declare class StoreFeatureModule {
  constructor();
  static ɵfac: i0.ɵɵFactoryDeclaration<StoreFeatureModule, never>;
  static ɵmod: i0.ɵɵNgModuleDeclaration<StoreFeatureModule, never, never, never>;
  static ɵinj: i0.ɵɵInjectorDeclaration<StoreFeatureModule>;
}
export declare class StoreModule {
  static forRoot<T = object, A extends Action$1 = Action$1>(reducers?: ActionReducerMap$1<T, A> | InjectionToken<ActionReducerMap$1<T, A>>, config?: SqliteRootConfig<T, A>): ModuleWithProviders<StoreRootModule>;
  static forFeature<T, A extends Action$1 = Action$1>(slice: FeatureSlice$1<T, A>): ModuleWithProviders<StoreFeatureModule>;
  static forFeature<T, A extends Action$1 = Action$1>(name: string, reducer: ActionReducer$1<T, A> | ActionReducerMap$1<T, A>, config?: SqliteStateConfig<T, A>): ModuleWithProviders<StoreFeatureModule>;
  static ɵfac: i0.ɵɵFactoryDeclaration<StoreModule, never>;
  static ɵmod: i0.ɵɵNgModuleDeclaration<StoreModule, never, never, never>;
  static ɵinj: i0.ɵɵInjectorDeclaration<StoreModule>;
}
export declare const nssReducerError: import("ngrx-sqlite-store").ActionCreator<"[ngrx-sqlite-store] Reducer Error", (props: {
  action: Action$1;
  error: unknown;
}) => {
  action: Action$1;
  error: unknown;
} & Action$1<"[ngrx-sqlite-store] Reducer Error">>;
declare class SqliteStoreCore {
  private readonly injector;
  readonly engine: StorageEngine;
  private readonly prewarm;
  /** Consumed by the first seed of each key: later seeds may follow writes. */
  private readonly cleared;
  private readonly actions;
  private readonly scanned;
  private readonly dispatcher;
  private readonly config;
  private readonly initial;
  private readonly reducers;
  private readonly metas;
  private readonly checks;
  private readonly cache;
  private readonly hooks;
  private readonly features;
  private readonly state;
  readonly status: import("@angular/core").Signal<"closed" | "opening" | "ready" | "error">;
  private work;
  private emission;
  private readonly maintenance;
  private startup?;
  private started;
  /** Router-store's synchronous feedback guard cannot span an async commit. */
  deferWholeState: boolean;
  private latestNavigationId?;
  private readonly pending;
  private readonly completions;
  private readonly subscription;
  initialize(): Promise<void>;
  private boot;
  private register;
  private warnedMeta;
  /** Session state is invisible to readers until its registration seed commits. */
  selectionReady(path: string): boolean;
  /** Internal registry/default snapshot for the read side, including pre-bootstrap roots. */
  selectionFeatures(): Record<string, unknown>;
  private seed;
  addFeatures(features: RegisteredFeature[]): void;
  removeFeatures(keys: string[]): void;
  private update;
  validate(action: Action$1): void;
  dispatchAsync(action: Action$1): Promise<void>;
  private enqueue;
  settle(): Promise<void>;
  purgeFeature(key: string): Promise<void>;
  private purge;
  ngOnDestroy(): void;
  static ɵfac: i0.ɵɵFactoryDeclaration<SqliteStoreCore, never>;
  static ɵprov: i0.ɵɵInjectableDeclaration<any>;
}
declare function resolveInitial(value: unknown): any;
/** Binary UTF-8 string keys and sortable IEEE-754 numeric keys. */
declare function encodeSortKey(value: string | number): string;
declare function decodeSortKey(key: string): string | number;
declare function newElementId(): string;
declare function encodeEntityId(id: string | number): string;
declare function decodeEntityId(id: string): string | number;
type EntityId = string | number;
interface EntityPositionIndex {
  readonly size: number;
  get(id: EntityId): number | undefined;
  values(): IterableIterator<number>;
}
/** Immutable compact index: reuse the ids' strings instead of a hash table. */
declare class EntityPositions implements EntityPositionIndex {
  private readonly ids;
  private readonly positions;
  readonly size: number;
  constructor(entries: Iterable<readonly [EntityId, number]>);
  get(id: EntityId): number | undefined;
  values(): IterableIterator<number>;
}
/** Transient classic-form ordering metadata; persisted as sortkey and pos. */
interface EntityOrder {
  positions: EntityPositionIndex;
  keys: Map<string, string | null>;
}
declare function getEntityOrder(state: object): EntityOrder | undefined;
declare function setEntityOrder(state: object, order: EntityOrder): void;
/** ~2 cannot occur at the start of a JSON-Pointer escaped object key. */
declare function entityValuePath(coll: string, id: string): string;
declare function readSubtree(exec: Pick<SqlExecutor, 'query'>, path: string, onRows?: (rows: NodeRow[]) => void): Promise<unknown | undefined>;
declare function readTransactionRoot(exec: Pick<SqlExecutor, 'query'>, path: string, onRows: (rows: NodeRow[]) => void): Promise<unknown | undefined>;
declare function readSubtreeCte(exec: Pick<SqlExecutor, 'query'>, path: string): Promise<unknown | undefined>;
export declare const createSelector: typeof ngrx.createSelector;
export declare const createSelectorFactory: typeof ngrx.createSelectorFactory;
export declare const defaultMemoize: typeof ngrx.defaultMemoize;
export declare const resultMemoize: typeof ngrx.resultMemoize;
export declare const createFeatureSelector: typeof ngrx.createFeatureSelector;
export declare const createFeature: typeof ngrx.createFeature;
export declare const select: typeof ngrx.select;
export { ACTIVE_RUNTIME_CHECKS, type Action, type ActionCreator, type ActionCreatorProps, type ActionReducer, type ActionReducerFactory, type ActionReducerMap, type ActionType, ActionsSubject, type ChangeSet, type CommittedCache, type Creator, type DefaultProjectorFn, FEATURE_REDUCERS, FEATURE_STATE_PROVIDER, type FeatureConfig, type FeatureSlice, type FunctionWithParametersType, INIT, INITIAL_REDUCERS, INITIAL_STATE, META_REDUCERS, type MemoizeFn, type MemoizedProjection, type MemoizedSelector, type MemoizedSelectorWithProps, type MetaReducer, type NotAllowedCheck, type QueryOptions, REDUCER_FACTORY, ROOT_STORE_PROVIDER, ReducerManagerDispatcher, ReducerObservable, type ReducerTypes, type RootStoreConfig, type RuntimeChecks, STORE_FEATURES, ScannedActionsSubject, type SelectSignalOptions, type SelectionEngine, type Selector, type SelectorWithProps, type SqlReader, type SqliteStoreConfig, StateObservable, type StorageHint, type StoreConfig, type TxReducer, UPDATE, USER_PROVIDED_META_REDUCERS, USER_RUNTIME_CHECKS, combineReducers, compose, createAction, createActionGroup, createReducerFactory, defaultStateFn, emptyProps, isNgrxMockEnvironment, props, reduceState, setNgrxMockEnvironment, union, COMMITTED_CACHE as ɵCOMMITTED_CACHE, POST_COMMIT_HOOK as ɵPOST_COMMIT_HOOK, SELECTION_ENGINE as ɵSELECTION_ENGINE, StorageEngine as ɵStorageEngine, brandEntityState as ɵbrandEntityState, decodeEntityId as ɵdecodeEntityId, dependencies as ɵdependencies, encodeEntityId as ɵencodeEntityId, encodeSortKey as ɵencodeSortKey, entityValuePath as ɵentityValuePath, getEntityOrder as ɵgetEntityOrder, isStoreTx as ɵisStoreTx, querySelector as ɵquerySelector, readSubtree as ɵreadSubtree, setEntityOrder as ɵsetEntityOrder, validateQueryIndexes as ɵvalidateQueryIndexes };