"use client";

import { useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi, type CreateProjectInput, type UpdateProjectInput } from "@/lib/api/projects";
import { useProjectStore } from "@/lib/stores";
import { useAuthStore } from "@/lib/stores";

export const projectKeys = {
  all: ["projects"] as const,
  list: () => [...projectKeys.all, "list"] as const,
};

export function useProjects() {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: projectKeys.list(),
    queryFn: () => projectsApi.list(),
    staleTime: 5 * 60 * 1000,
    enabled: !!token,
  });
}

export function useSelectedProject() {
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId);
  const setSelectedProjectId = useProjectStore((s) => s.setSelectedProjectId);
  const { data, isLoading } = useProjects();

  const projects = useMemo(() => data?.data ?? [], [data]);
  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  // Auto-select first project if none selected (in useEffect to avoid setState during render)
  useEffect(() => {
    if (!isLoading && projects.length > 0 && !selectedProject && selectedProjectId !== projects[0]?.id) {
      setSelectedProjectId(projects[0].id);
    }
  }, [isLoading, projects, selectedProject, selectedProjectId, setSelectedProjectId]);

  return {
    project: selectedProject ?? projects[0] ?? null,
    projects,
    selectedProjectId,
    setSelectedProjectId,
    isLoading,
  };
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  const setSelectedProjectId = useProjectStore((s) => s.setSelectedProjectId);

  return useMutation({
    mutationFn: (input: CreateProjectInput) => projectsApi.create(input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.list() });
      setSelectedProjectId(data.id);
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, input }: { projectId: string; input: UpdateProjectInput }) =>
      projectsApi.update(projectId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.list() });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId);
  const setSelectedProjectId = useProjectStore((s) => s.setSelectedProjectId);

  return useMutation({
    mutationFn: (projectId: string) => projectsApi.delete(projectId),
    onSuccess: (_data, deletedProjectId) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.list() });
      if (selectedProjectId === deletedProjectId) {
        setSelectedProjectId(null);
      }
    },
  });
}
