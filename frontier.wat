(module
  (memory (export "memory") 1)
  ;; Compute one row of 16-bit frontier endpoints. A zero sentinel on each
  ;; side represents an unreachable predecessor. All coordinates count lines.
  (func (export "row")
    (param $a i32) (param $b i32) (param $n i32) (param $m i32)
    (param $previous i32) (param $destination i32)
    (param $diagonal i32) (param $previousLow i32) (param $width i32)
    (param $oldCounts i32) (param $newCounts i32) (param $remaining i32)
    (result i32)
    (local $at i32) (local $left i32) (local $right i32)
    (local $delete i32) (local $insert i32) (local $x i32) (local $y i32)
    (local $leftToDelete i32) (local $first i32) (local $last i32)
    (local $mismatch i32)
    (local.set $first (i32.const 2147483647))
    (local.set $last (i32.const -2147483648))
    ;; The diagonal advances twice as fast as its row index, in two-byte cells.
    (local.set $at (i32.add (local.get $previous)
      (i32.add (i32.sub (local.get $diagonal) (local.get $previousLow)) (i32.const 1))))
    (local.set $destination (i32.add (local.get $destination) (i32.const 2)))
    (block $done
      (loop $loop
        (br_if $done (i32.eqz (local.get $width)))
        (local.set $left (i32.load16_u (local.get $at)))
        (local.set $right (i32.load16_u offset=2 (local.get $at)))
        (local.set $delete (select (local.get $left) (i32.const -1)
          (i32.and (i32.ne (local.get $left) (i32.const 0)) (i32.le_u (local.get $left) (local.get $n)))))
        (local.set $insert (i32.sub (local.get $right) (i32.const 1)))
        (local.set $insert (select (local.get $insert) (i32.const -1)
          (i32.and (i32.ne (local.get $right) (i32.const 0))
            (i32.le_s (i32.sub (local.get $insert) (local.get $diagonal)) (local.get $m)))))
        (local.set $x (select (local.get $delete) (local.get $insert)
          (i32.ge_s (local.get $delete) (local.get $insert))))
        (if (i32.ge_s (local.get $x) (i32.const 0)) (then
          (local.set $y (i32.sub (local.get $x) (local.get $diagonal)))
          ;; On a vector mismatch, ctz gives the number of matching lanes.
          (block $endMatch
            (block $scalar
              (loop $vector
                (br_if $scalar (i32.or
                  (i32.gt_u (i32.add (local.get $x) (i32.const 8)) (local.get $n))
                  (i32.gt_u (i32.add (local.get $y) (i32.const 8)) (local.get $m))))
                (local.set $mismatch (i16x8.bitmask (i16x8.ne
                  (v128.load (i32.add (local.get $a) (i32.shl (local.get $x) (i32.const 1))))
                  (v128.load (i32.add (local.get $b) (i32.shl (local.get $y) (i32.const 1)))))))
                (if (local.get $mismatch) (then
                  (local.set $mismatch (i32.ctz (local.get $mismatch)))
                  (local.set $x (i32.add (local.get $x) (local.get $mismatch)))
                  (local.set $y (i32.add (local.get $y) (local.get $mismatch)))
                  (br $endMatch)))
                (local.set $x (i32.add (local.get $x) (i32.const 8)))
                (local.set $y (i32.add (local.get $y) (i32.const 8)))
                (br $vector)))
            (loop $scalarTail
              (br_if $endMatch (i32.or
                (i32.ge_u (local.get $x) (local.get $n)) (i32.ge_u (local.get $y) (local.get $m))))
              (br_if $endMatch (i32.ne
                (i32.load16_u (i32.add (local.get $a) (i32.shl (local.get $x) (i32.const 1))))
                (i32.load16_u (i32.add (local.get $b) (i32.shl (local.get $y) (i32.const 1))))))
              (local.set $x (i32.add (local.get $x) (i32.const 1)))
              (local.set $y (i32.add (local.get $y) (i32.const 1)))
              (br $scalarTail)))
          (if (i32.and (i32.eq (local.get $x) (local.get $n))
                        (i32.eq (local.get $y) (local.get $m)))
            (then (return (i32.const 1))))
          (local.set $leftToDelete (i32.shr_s (i32.sub (i32.add (local.get $remaining)
            (i32.sub (local.get $n) (local.get $m))) (local.get $diagonal)) (i32.const 1)))
          (if (i32.and
            (i32.le_u (i32.load (i32.add (local.get $oldCounts) (i32.shl (local.get $x) (i32.const 2))))
                      (local.get $leftToDelete))
            (i32.le_u (i32.load (i32.add (local.get $newCounts) (i32.shl (local.get $y) (i32.const 2))))
                      (i32.sub (local.get $remaining) (local.get $leftToDelete))))
            (then
              (i32.store16 (local.get $destination) (i32.add (local.get $x) (i32.const 1)))
              (if (i32.eq (local.get $first) (i32.const 2147483647))
                (then (local.set $first (local.get $diagonal))))
              (local.set $last (local.get $diagonal))))))
        (local.set $at (i32.add (local.get $at) (i32.const 2)))
        (local.set $destination (i32.add (local.get $destination) (i32.const 2)))
        (local.set $diagonal (i32.add (local.get $diagonal) (i32.const 2)))
        (local.set $width (i32.sub (local.get $width) (i32.const 1)))
        (br $loop)))
    ;; The next edit can reach only one diagonal beyond either live edge.
    (i32.store (i32.const 0) (local.get $first))
    (i32.store (i32.const 4) (local.get $last))
    (i32.const 0)))
