"""Submitted contract + real SDK transfer interface; simulated EVM host, not live receipts.
The explicit snapshot models transaction rollback and is not an assertion that asynchronous
external delivery failures automatically restore GenVM state.
"""
import pytest
from test_direct import env, reviewed, time, BASE, C, X


def test_actual_contract_withdrawal_fixed_recipient_balance_and_replay(env, monkeypatch):
    from genlayer import Address
    from genlayer._internal.on_chain import eth
    vm, c = env
    aid, _ = reviewed(vm, c)
    time(vm, BASE+60)
    c.settle_agreement(aid)
    balances = {C: 17}
    emitted = []
    def host_send(recipient, calldata, value):
        key = str(recipient).lower()
        assert calldata == b""
        balances[key] = balances.get(key, 0)+int(value)
        emitted.append((key, int(value)))
    monkeypatch.setattr(eth, "perform_send", host_send)
    with vm.prank(Address(X)):
        with pytest.raises(Exception, match="nothing_to_withdraw"):
            c.withdraw_credit(X)
        assert c.withdraw_credit(C) == "100"
        assert balances[C] == 117
        assert emitted == [(C, 100)]
        assert c.credit_of(C) == "0"
        with pytest.raises(Exception, match="nothing_to_withdraw"):
            c.withdraw_credit(C)


def test_host_rejection_transaction_snapshot_preserves_credit(env, monkeypatch):
    from genlayer._internal.on_chain import eth
    vm, c = env
    aid, _ = reviewed(vm, c)
    time(vm, BASE+60)
    c.settle_agreement(aid)
    def reject(*args, **kwargs):
        raise RuntimeError("host_fee_budget_rejected")
    monkeypatch.setattr(eth, "perform_send", reject)
    snapshot = vm.snapshot()
    with pytest.raises(RuntimeError, match="host_fee_budget"):
        try:
            c.withdraw_credit(C)
        except Exception:
            vm.revert(snapshot)
            raise
    assert c.credit_of(C) == "100"
