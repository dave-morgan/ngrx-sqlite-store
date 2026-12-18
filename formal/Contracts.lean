import Std

/- Pure contracts for the storage algorithms. Inputs are validated scalar tokens,
   finite integer positions, and exact encoded byte and bind counts. -/
namespace Store

inductive Token where
  | literal (bytes : List UInt8)
  | shortEscape (letter : UInt8)
  | unicodeEscape (a b c d : UInt8)

def encode : Token → List UInt8
  | .literal bs => bs
  | .shortEscape c => [92, c]
  | .unicodeEscape a b c d => [92, 117, a, b, c, d]

def width : Token → Nat
  | .literal bs => bs.length
  | .shortEscape _ => 2
  | .unicodeEscape .. => 6

theorem quotedStringSize (ts : List Token) :
    ([34] ++ ts.flatMap encode ++ [34]).length = 2 + (ts.map width).sum := by
  have h : (ts.flatMap encode).length = (ts.map width).sum := by
    induction ts with
    | nil => rfl
    | cons t rest ih =>
      cases t <;> simp [encode, width, ih] <;> omega
  simp only [List.length_append, h, List.length_cons, List.length_nil]
  omega

/- Both chunks and SQL groups extend a nonempty group only when it fits.
   Starting with a nonempty group avoids a spurious empty final batch. -/
variable {α : Type}

def pack (fits : List α → Bool) (group : List α) : List α → List (List α)
  | [] => [group]
  | x :: xs =>
    if fits (group ++ [x]) then pack fits (group ++ [x]) xs
    else group :: pack fits [x] xs

theorem pack_exact (fits : List α → Bool) (group xs : List α) :
    (pack fits group xs).flatten = group ++ xs := by
  induction xs generalizing group with
  | nil => simp [pack]
  | cons x xs ih =>
    rw [pack]
    split <;> simp [ih]

theorem pack_valid (fits : List α → Bool) (valid : List α → Prop)
    (group xs : List α) (start : valid group)
    (single : ∀ x ∈ xs, valid [x])
    (extend : ∀ g x, valid g → fits (g ++ [x]) = true → valid (g ++ [x])) :
    ∀ g ∈ pack fits group xs, valid g := by
  induction xs generalizing group with
  | nil => simpa [pack] using start
  | cons x xs ih =>
    have rest : ∀ y ∈ xs, valid [y] := fun y hy => single y (by simp [hy])
    rw [pack]
    split
    · exact ih _ (extend _ _ start (by assumption)) rest
    · intro g hg
      rcases List.mem_cons.mp hg with h | h
      · exact h ▸ start
      · exact ih [x] (single x (by simp)) rest g h

def chunks (cap : Nat) (g : List (List UInt8)) := decide (g.flatten.length ≤ cap)

theorem reassemble (cap : Nat) (first : List UInt8) (xs : List (List UInt8)) :
    ((pack (chunks cap) [first] xs).map List.flatten).flatten = (first :: xs).flatten := by
  rw [← List.flatten_flatten, pack_exact]
  rfl

theorem chunk_cap (cap : Nat) (minimum : 4 ≤ cap) (hard : cap ≤ 1048576)
    (first : List UInt8) (xs : List (List UInt8))
    (scalar : ∀ s ∈ first :: xs, 1 ≤ s.length ∧ s.length ≤ 4) :
    ∀ g ∈ pack (chunks cap) [first] xs,
      0 < g.flatten.length ∧ g.flatten.length ≤ cap ∧ g.flatten.length ≤ 1048576 := by
  apply pack_valid
  · have h := scalar first (by simp)
    simp
    omega
  · intro s hs
    have h := scalar s (by simp [hs])
    simp
    omega
  · intro g x hg fits
    simp [chunks] at fits hg
    simp
    omega

structure Cost where
  bytes : Nat
  binds : Nat

/- RowWriter starts every statement with the fixed SQL and its bindings.
   VALUES separates both placeholders and parameters. json_each has one
   separator in the encoded parameter and no per-row bindings. -/
structure Frame where
  fixed : Cost
  separator : Nat

def payload (f : Frame) (g : List Cost) :=
  f.fixed.bytes + (g.map Cost.bytes).sum + f.separator * (g.length - 1)
def binds (f : Frame) (g : List Cost) := f.fixed.binds + (g.map Cost.binds).sum
def fitsSql (f : Frame) (g : List Cost) :=
  decide (payload f g ≤ 262144 ∧ binds f g ≤ 999)

theorem batch_budget (f : Frame) (first : Cost) (xs : List Cost)
    (legal : ∀ row ∈ first :: xs, f.fixed.binds + row.binds ≤ 999) :
    ∀ g ∈ pack (fitsSql f) [first] xs,
      g ≠ [] ∧ binds f g ≤ 999 ∧ (payload f g ≤ 262144 ∨ g.length = 1) := by
  apply pack_valid
  · simpa [binds] using legal first (by simp)
  · intro x hx
    simpa [binds] using legal x (by simp [hx])
  · intro g x _ h
    simp [fitsSql] at h
    exact ⟨by simp, h.2, Or.inl h.1⟩

/- A driver array can contain multiple SQL statements. Each statement has
   its own bind budget. Here only the encoded statement sizes are summed. -/
def transport (sizes : List Nat) := 2 + sizes.sum + (sizes.length - 1)
def fitsTransport (sizes : List Nat) := decide (transport sizes ≤ 262144)

theorem transport_budget (first : Nat) (rest : List Nat) :
    let groups := pack fitsTransport [first] rest
    groups.flatten = first :: rest ∧
      ∀ g ∈ groups, g ≠ [] ∧ (transport g ≤ 262144 ∨ g.length = 1) := by
  constructor
  · exact pack_exact fitsTransport [first] rest
  · apply pack_valid
    · simp
    · intro x _
      simp
    · intro g x _ h
      exact ⟨by simp, Or.inl (of_decide_eq_true h)⟩

/- ordering.ts retains candidate positions only when adjacent gaps are safe.
   Use exact integer units of the minimum gap, excluding floating point. -/
def ordered : List Int → Bool
  | [] | [_] => true
  | x :: y :: rest => decide (x < y) && ordered (y :: rest)

theorem accepted_order (xs : List Int) (h : ordered xs = true) :
    xs.Pairwise (· < ·) := by
  induction xs with
  | nil => simp
  | cons x xs ih =>
    cases xs with
    | nil => simp
    | cons y ys =>
      simp [ordered] at h
      have tail := ih h.2
      apply List.pairwise_cons.mpr
      refine ⟨?_, tail⟩
      intro z hz
      rcases List.mem_cons.mp hz with rfl | hz
      · exact h.1
      · exact Int.lt_trans h.1 ((List.pairwise_cons.mp tail).1 z hz)

def initial (n : Nat) := (List.range' 1 n).map Int.ofNat
def normalize (xs : List Int) := if ordered xs then xs else initial xs.length

theorem normalize_order (xs : List Int) :
    (normalize xs).length = xs.length ∧ (normalize xs).Pairwise (· < ·) := by
  unfold normalize
  split
  · exact ⟨rfl, accepted_order _ (by assumption)⟩
  · have h (n start : Nat) : ((List.range' start n).map Int.ofNat).Pairwise (· < ·) := by
      induction n generalizing start with
      | zero => simp
      | succ n ih =>
        rw [List.range'_succ, List.map_cons, List.pairwise_cons]
        refine ⟨?_, ih _⟩
        intro y hy
        obtain ⟨k, hk, rfl⟩ := List.mem_map.mp hy
        have hk' := List.mem_range'_1.mp hk
        apply Int.ofNat_lt.mpr
        omega
    exact ⟨by simp [initial], h _ _⟩

/- Rows are read in ascending position order. Pairing each value with a
   normalized position preserves duplicates as well as their order. -/
theorem ordered_rows (positions : List Int) (items : List α)
    (aligned : positions.length = items.length) :
    let rows := (normalize positions).zip items
    rows.map Prod.snd = items ∧ (rows.map Prod.fst).Pairwise (· < ·) := by
  obtain ⟨hlen, horder⟩ := normalize_order positions
  have same := hlen.trans aligned
  constructor
  · exact List.map_snd_zip (by omega)
  · rw [List.map_fst_zip (by omega)]
    exact horder

/- A send occupies a slot until its result is consumed. A failed batch can
   stop the trace at any prefix. Promise settlement alone frees no slot. -/
inductive Pipeline : Nat → Nat → Prop where
  | empty : Pipeline 0 0
  | send {sent consumed : Nat} : Pipeline sent consumed →
      sent - consumed < 2 → Pipeline (sent + 1) consumed
  | consume {sent consumed : Nat} : Pipeline sent consumed →
      consumed < sent → Pipeline sent (consumed + 1)

theorem pipeline_window {sent consumed : Nat} (h : Pipeline sent consumed) :
    consumed ≤ sent ∧ sent ≤ consumed + 2 := by
  induction h with
  | empty => decide
  | send _ _ ih => omega
  | consume _ _ ih => omega

theorem unresolved_limit {sent consumed settled : Nat} (h : Pipeline sent consumed)
    (awaited : consumed ≤ settled) (issued : settled ≤ sent) :
    sent - settled ≤ 2 ∧ (sent = consumed → settled = sent) := by
  have window := pipeline_window h
  omega

/- Counting groups assumes a nonempty initial group. Any split consumes
   at least one input. An oversized singleton remains a single group. -/
theorem group_count (fits : List α → Bool) (first : α) (rest : List α) :
    (pack fits [first] rest).length ≤ (first :: rest).length := by
  have bound (group xs : List α) : (pack fits group xs).length ≤ xs.length + 1 := by
    induction xs generalizing group with
    | nil => simp [pack]
    | cons x xs ih =>
      rw [pack]
      split
      · exact Nat.le.step (ih _)
      · simpa using Nat.succ_le_succ (ih [x])
  exact bound _ _

/- One ordered key per own property. The predicate represents the actual
   transaction comparison, including its missing-value rule. -/
theorem changed_key_budget (keys : List α) (changed : α → Bool) (unique : keys.Nodup) :
    let work := keys.filter changed
    work.Nodup ∧ work.length ≤ keys.length ∧
      (∀ key, key ∈ work ↔ key ∈ keys ∧ changed key = true) ∧
      ((∀ key ∈ keys, changed key = false) → work = []) := by
  refine ⟨unique.filter _, List.length_filter_le _ _, fun _ => List.mem_filter, ?_⟩
  intro same
  apply List.eq_nil_iff_forall_not_mem.mpr
  intro key present
  obtain ⟨member, keep⟩ := List.mem_filter.mp present
  simp [same key member] at keep

end Store
