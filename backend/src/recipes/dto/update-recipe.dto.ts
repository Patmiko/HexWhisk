import { PartialType } from "@nestjs/swagger";

import { CreateRecipeDto } from "./create-recipe.dto";

/** Any subset of the create fields. Sending ingredientsText or preparationText replaces the whole list. */
export class UpdateRecipeDto extends PartialType(CreateRecipeDto) {}
