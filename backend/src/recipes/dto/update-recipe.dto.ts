import { OmitType, PartialType } from "@nestjs/swagger";

import { CreateRecipeDto } from "./create-recipe.dto";

/**
 * Any subset of the recipe fields as JSON. Sending `ingredients` or `steps` replaces the whole list.
 * Photos and videos are changed through /recipes/:id/media.
 */
export class UpdateRecipeDto extends PartialType(OmitType(CreateRecipeDto, ["media"] as const)) {}
