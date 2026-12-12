import { useFetchAgent } from '@/hooks/use-agent-request';
import { useEffect, useLayoutEffect } from 'react';
import { useParams } from 'react-router';
import { dslToGraph } from '../utils/dsl-bridge';
import {
  clearRestoredDraftBase,
  getActiveAgentId,
  getGraphOwner,
  hasUnsettledDraftSave,
  isDetailOlderThanConfirmed,
  setActiveAgentId,
  setGraphOwner,
} from './draft-session';
import { useSetGraphInfo } from './use-set-graph';

export const useFetchDataOnMount = () => {
  const { id } = useParams();
  const { loading, data, refetch } = useFetchAgent();
  const setGraphInfo = useSetGraphInfo();

  // The graph store outlives a route transition. Empty it before retrieval
  // nodes mount for the next agent, so they cannot query the previous agent's
  // dataset ids while the new detail request is pending.
  useLayoutEffect(() => {
    if (!id) return;
    setActiveAgentId(id);
    // Remounting the same canvas must keep a graph a restore just applied.
    // Clearing is only for a different agent's store.
    if (getGraphOwner() !== id) {
      setGraphOwner(null);
      setGraphInfo({ nodes: [], edges: [] });
    }
    return () => {
      if (getActiveAgentId() === id) setActiveAgentId(undefined);
    };
  }, [id, setGraphInfo]);

  useEffect(() => {
    if (!data?.dsl) return;
    const canvasId = data.id;
    if (id && canvasId && canvasId !== id) return;
    // A detail response can be older than a draft write still in flight.
    if (canvasId && hasUnsettledDraftSave(canvasId)) return;
    if (canvasId && isDetailOlderThanConfirmed(canvasId, data.update_time)) {
      return;
    }
    setGraphInfo(dslToGraph(data.dsl));
    if (canvasId) {
      setGraphOwner(canvasId);
      clearRestoredDraftBase(canvasId);
    }
  }, [setGraphInfo, data, id]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { loading, flowDetail: data };
};
