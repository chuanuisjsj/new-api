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
 * Keeps only the groups that can serve every selected model, so a key
 * limited to those models is never created under a group that cannot
 * serve them. A group whose models are unknown (lookup pending or
 * failed) is kept: a missing mapping must not hide options the user
 * could still pick.
 */
export function filterGroupsByModels<T extends { value: string }>(
  groups: readonly T[],
  groupModels: ReadonlyMap<string, readonly string[]> | undefined,
  selectedModels: readonly string[]
): T[] {
  if (selectedModels.length === 0) return [...groups]
  return groups.filter((group) => {
    const models = groupModels?.get(group.value)
    if (!models) return true
    return selectedModels.every((model) => models.includes(model))
  })
}
