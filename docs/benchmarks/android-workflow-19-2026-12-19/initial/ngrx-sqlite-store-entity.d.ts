import { Comparer, Comparer as Comparer$1, Dictionary, EntityAdapter as EntityAdapter$1, EntityMap, EntityMap as EntityMap$1, EntityMapOne, EntityMapOne as EntityMapOne$1, EntityState, EntityState as EntityState$1, IdSelector, IdSelector as IdSelector$1, Predicate, Predicate as Predicate$1, Update, Update as Update$1 } from "@ngrx/entity";
import { SqlValue, StoreTx } from "ngrx-sqlite-store";
import { MemoizedSelector } from "@ngrx/store";
type QueryValue = string | number | boolean | null;
interface QueryOperators {
  eq?: QueryValue;
  ne?: QueryValue;
  lt?: QueryValue;
  lte?: QueryValue;
  gt?: QueryValue;
  gte?: QueryValue;
  in?: readonly QueryValue[];
  like?: string;
}
interface Where {
  [field: string]: QueryValue | QueryOperators | readonly Where[] | Where | undefined;
  and?: readonly Where[];
  or?: readonly Where[];
  not?: Where;
}
interface QueryPage {
  where?: Where;
  offset: number;
  limit: number;
}
interface EntityQueries<S, T, Id = string | number> {
  count(where?: Where): MemoizedSelector<S, number>;
  ids(where?: Where): MemoizedSelector<S, Id[]>;
  exists(where?: Where): MemoizedSelector<S, boolean>;
  page(options: QueryPage): MemoizedSelector<S, T[]>;
}
interface CompiledWhere {
  sql: string;
  params: SqlValue[];
  test: (entity: unknown) => boolean;
  fields: ReadonlySet<string>;
}
/** Compile once to parameterized SQL and the exact same two-valued JS predicate. */
declare function compileWhere(where?: Where): CompiledWhere;
declare function entityQueries<S, T, Id = string | number>(selectState?: (state: S) => EntityState$1<T>, selectId?: (entity: T) => string | number, sorted?: boolean): EntityQueries<S, T, Id>;
/** Transaction-bound operations returned by adapter.at(tx, path). */
interface EntityOperations<T> {
  addOne(entity: T): Promise<void>;
  addMany(entities: T[]): Promise<void>;
  setAll(entities: T[]): Promise<void>;
  setOne(entity: T): Promise<void>;
  setMany(entities: T[]): Promise<void>;
  removeOne(id: string | number): Promise<void>;
  removeMany(idsOrPredicate: string[] | number[] | Predicate$1<T>): Promise<void>;
  removeAll(): Promise<void>;
  updateOne(update: Update$1<T>): Promise<void>;
  updateMany(updates: Update$1<T>[]): Promise<void>;
  upsertOne(entity: T): Promise<void>;
  upsertMany(entities: T[]): Promise<void>;
  mapOne(map: EntityMapOne$1<T>): Promise<void>;
  map(map: EntityMap$1<T>): Promise<void>;
}
interface ClassicOperations<T> {
  addOne<S extends EntityState$1<T>>(entity: T, state: S): S;
  addMany<S extends EntityState$1<T>>(entities: T[], state: S): S;
  setAll<S extends EntityState$1<T>>(entities: T[], state: S): S;
  setOne<S extends EntityState$1<T>>(entity: T, state: S): S;
  setMany<S extends EntityState$1<T>>(entities: T[], state: S): S;
  removeOne<S extends EntityState$1<T>>(key: string, state: S): S;
  removeOne<S extends EntityState$1<T>>(key: number, state: S): S;
  removeMany<S extends EntityState$1<T>>(keys: string[], state: S): S;
  removeMany<S extends EntityState$1<T>>(keys: number[], state: S): S;
  removeMany<S extends EntityState$1<T>>(predicate: Predicate$1<T>, state: S): S;
  removeAll<S extends EntityState$1<T>>(state: S): S;
  updateOne<S extends EntityState$1<T>>(update: Update$1<T>, state: S): S;
  updateMany<S extends EntityState$1<T>>(updates: Update$1<T>[], state: S): S;
  upsertOne<S extends EntityState$1<T>>(entity: T, state: S): S;
  upsertMany<S extends EntityState$1<T>>(entities: T[], state: S): S;
  mapOne<S extends EntityState$1<T>>(map: EntityMapOne$1<T>, state: S): S;
  map<S extends EntityState$1<T>>(map: EntityMap$1<T>, state: S): S;
}
type DualOperations<T> = { [K in keyof EntityOperations<T>]: ClassicOperations<T>[K] & ((tx: StoreTx, ...args: Parameters<EntityOperations<T>[K]>) => Promise<void>); };
type EntityAdapter<T, IdType = string | number> = Omit<EntityAdapter$1<T, IdType>, keyof EntityOperations<T>> & DualOperations<T> & {
  at(tx: StoreTx, path: string): EntityOperations<T>;
  query(): EntityQueries<EntityState$1<T>, T, IdType>;
  query<S>(selectState: (state: S) => EntityState$1<T>): EntityQueries<S, T, IdType>;
};
interface EntityOptions<T> {
  query?: {
    index: readonly string[];
  };
  sortKey?: (entity: T) => string | number;
  selectId?: (entity: T) => string | number;
  sortComparer?: false | Comparer$1<T>;
}
export declare function createEntityAdapter<T extends {
  id: string | number;
}>(options?: {
  sortComparer?: false | Comparer$1<T>;
  sortKey?: (entity: T) => string | number;
  query?: {
    index: readonly string[];
  };
}): EntityAdapter<T, T extends {
  id: infer U;
} ? U : never>;
export declare function createEntityAdapter<T>(options: {
  selectId: (entity: T) => string;
  sortComparer?: false | Comparer$1<T>;
  sortKey?: (entity: T) => string | number;
  query?: {
    index: readonly string[];
  };
}): EntityAdapter<T, string>;
export declare function createEntityAdapter<T>(options: {
  selectId: (entity: T) => number;
  sortComparer?: false | Comparer$1<T>;
  sortKey?: (entity: T) => string | number;
  query?: {
    index: readonly string[];
  };
}): EntityAdapter<T, number>;
export declare function createEntityAdapter<T>(options: {
  selectId: IdSelector$1<T>;
  sortComparer?: false | Comparer$1<T>;
  sortKey?: (entity: T) => string | number;
  query?: {
    index: readonly string[];
  };
}): EntityAdapter<T>;
export declare function createEntityAdapter<T>(): EntityAdapter<T>;
export { type Comparer, Dictionary, type EntityAdapter, type EntityMap, type EntityMapOne, type EntityOperations, type EntityOptions, type EntityQueries, type EntityState, type IdSelector, type Predicate, type QueryOperators, type QueryPage, type QueryValue, type Update, type Where };