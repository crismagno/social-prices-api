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
import CreateShippingRuleDto from './interfaces/dto/createShippingRule.dto';
import UpdateShippingRuleDto from './interfaces/dto/updateShippingRule.dto';
import { IShippingRuleEntity } from './interfaces/shipping-rules.interface';
import { ShippingRulesService } from './shipping-rules.service';

// Unknown fields are dropped: the owner of a rule is always who is signed in.
const validation = new ValidationPipe({ transform: true, whitelist: true });

@Controller('api/v1/shipping-rules')
export class ShippingRulesController {
	constructor(private _shippingRulesService: ShippingRulesService) {}

	@Post('/userTableState')
	@UsePipes(ValidationPipe)
	public async findByUserTableState(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() tableState: ITableStateRequest<IShippingRuleEntity>,
	): Promise<ITableStateResponse<IShippingRuleEntity[]>> {
		return await this._shippingRulesService.findByUserTableState(
			authPayload._id,
			tableState,
		);
	}

	@Get('/active')
	public async findActive(
		@AuthPayload() authPayload: IAuthPayload,
	): Promise<IShippingRuleEntity[]> {
		return await this._shippingRulesService.findActiveByUser(authPayload._id);
	}

	@Get('/:shippingRuleId')
	public async findById(
		@AuthPayload() authPayload: IAuthPayload,
		@Param('shippingRuleId', ValidationParamsPipe) shippingRuleId: string,
	): Promise<IShippingRuleEntity | null> {
		return await this._shippingRulesService.findById(
			shippingRuleId,
			authPayload._id,
		);
	}

	@Post('/')
	@UsePipes(validation)
	public async create(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() createShippingRuleDto: CreateShippingRuleDto,
	): Promise<IShippingRuleEntity> {
		return await this._shippingRulesService.create(
			authPayload._id,
			createShippingRuleDto,
		);
	}

	@Put('/')
	@UsePipes(validation)
	public async update(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() updateShippingRuleDto: UpdateShippingRuleDto,
	): Promise<IShippingRuleEntity> {
		return await this._shippingRulesService.update(
			authPayload._id,
			updateShippingRuleDto,
		);
	}

	@Delete('/:shippingRuleId')
	public async remove(
		@AuthPayload() authPayload: IAuthPayload,
		@Param('shippingRuleId', ValidationParamsPipe) shippingRuleId: string,
	): Promise<void> {
		await this._shippingRulesService.remove(authPayload._id, shippingRuleId);
	}
}
