import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Put,
	UsePipes,
	ValidationPipe,
} from '@nestjs/common';

import { ValidationParamsPipe } from '../../shared/pipes/validation-params-pipe';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { AuthPayload } from '../auth/decorators/current-user.decorator';
import { IAuthPayload } from '../auth/interfaces/auth.types';
import CreateTaxRuleDto from './interfaces/dto/createTaxRule.dto';
import UpdateTaxRuleDto from './interfaces/dto/updateTaxRule.dto';
import { ITaxRuleEntity } from './interfaces/tax-rules.interface';
import { TaxRulesService } from './tax-rules.service';

// Unknown fields are dropped: the owner of a rule is always who is signed in.
const validation = new ValidationPipe({ transform: true, whitelist: true });

@Controller('api/v1/tax-rules')
export class TaxRulesController {
	constructor(private _taxRulesService: TaxRulesService) {}

	@Post('/userTableState')
	@UsePipes(ValidationPipe)
	public async findByUserTableState(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() tableState: ITableStateRequest<ITaxRuleEntity>,
	): Promise<ITableStateResponse<ITaxRuleEntity[]>> {
		return await this._taxRulesService.findByUserTableState(
			authPayload._id,
			tableState,
		);
	}

	@Get('/active')
	public async findActive(
		@AuthPayload() authPayload: IAuthPayload,
	): Promise<ITaxRuleEntity[]> {
		return await this._taxRulesService.findActiveByUser(authPayload._id);
	}

	@Get('/:taxRuleId')
	public async findById(
		@AuthPayload() authPayload: IAuthPayload,
		@Param('taxRuleId', ValidationParamsPipe) taxRuleId: string,
	): Promise<ITaxRuleEntity | null> {
		return await this._taxRulesService.findById(taxRuleId, authPayload._id);
	}

	@Post('/')
	@UsePipes(validation)
	public async create(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() createTaxRuleDto: CreateTaxRuleDto,
	): Promise<ITaxRuleEntity> {
		return await this._taxRulesService.create(
			authPayload._id,
			createTaxRuleDto,
		);
	}

	@Put('/')
	@UsePipes(validation)
	public async update(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() updateTaxRuleDto: UpdateTaxRuleDto,
	): Promise<ITaxRuleEntity> {
		return await this._taxRulesService.update(
			authPayload._id,
			updateTaxRuleDto,
		);
	}

	@Delete('/:taxRuleId')
	public async remove(
		@AuthPayload() authPayload: IAuthPayload,
		@Param('taxRuleId', ValidationParamsPipe) taxRuleId: string,
	): Promise<void> {
		await this._taxRulesService.remove(authPayload._id, taxRuleId);
	}
}
