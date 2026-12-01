/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/

/**
 * Keeps only the groups proven to serve every selected model, so a key
 * limited to those models is never created under a group that cannot
 * serve them. Proof is the per-group model lookup, which only lists
 * models of enabled channels: a group with no proven models — lookup
 * pending, failed, or genuinely empty — is hidden, never kept as a
 * fallback. With no model selected, only groups with at least one
 * proven model stay; a group with no models at all cannot serve any key.
 */
export function filterGroupsByModels<T extends { value: string }>(
  groups: readonly T[],
  groupModels: ReadonlyMap<string, readonly string[]> | undefined,
  selectedModels: readonly string[]
): T[] {
  if (!groupModels) return []
  return groups.filter((group) => {
    const models = groupModels.get(group.value)
    if (!models || models.length === 0) return false
    return selectedModels.every((model) => models.includes(model))
  })
}
